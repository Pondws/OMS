import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import type { OrderStatus, Prisma } from "../generated/prisma/client"
import { createSku, login, prisma, resetShop, ROUNDS_TIMEOUT } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Sku = Awaited<ReturnType<typeof createSku>>
type Body = Record<string, unknown>
type Answer = { status: number; body: { data: Body; message: string } }
type Step = { to: OrderStatus; isPrimary: boolean; isAllowed: boolean; blockers: string[] }

const ORDERS = "/api/v1/orders"
const TICKETS = "/api/v1/production/orders"
const SETS = "/api/v1/product-sets"

let manager: Session
let kitchen: Session

beforeAll(async () => {
  manager = await login("MANAGER")
  kitchen = await login("KITCHEN")
})
beforeEach(resetShop)

const createSkus = async (stocks: Record<string, number>) => {
  const skus: Record<string, Sku> = {}
  for (const [code, stock] of Object.entries(stocks)) skus[code] = await createSku(stock, code)
  return skus
}

/** ทุก SKU อยู่ในกลุ่มเดียวที่เลือกซ้ำได้ ตัวที่ออเดอร์ไม่ได้เลือกจึงอยู่ในเซ็ตด้วย */
const createSet = (skus: Sku[], name = "เซ็ตปีใหม่") =>
  prisma.productSet.create({
    data: {
      name,
      price: "590.00",
      groups: {
        create: {
          name: "คุกกี้",
          pickCount: 6,
          options: { create: skus.map(({ id }, sortOrder) => ({ skuId: id, sortOrder })) },
        },
      },
    },
  })

/** `quantity` คือจำนวนต่อ 1 เซ็ต */
type Pick = { sku: Sku; quantity: number; groupName?: string | null; extraPrice?: string }
type Line = { quantity: number; sku?: Sku; setId?: string; picks?: Pick[]; unitPrice?: string }

/** ใส่ฐานข้อมูลตรง ๆ เพราะ API ยังไม่รับเซ็ต บรรทัดที่ไม่มีทั้ง `sku` และ `setId` คือเค้กสั่งทำ */
const seedOrder = (lines: Line[], data: Partial<Prisma.OrderUncheckedCreateInput> = {}) =>
  prisma.order.create({
    data: {
      requestId: randomUUID(),
      status: "CONFIRMED",
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: new Date(),
      itemsTotal: "1000",
      total: "1000",
      receivedAmount: "1000",
      createdById: manager.userId,
      items: {
        create: lines.map(({ sku, setId, picks = [], quantity, unitPrice = "1" }, sortOrder) => ({
          type: setId ? ("SET" as const) : sku ? ("SKU" as const) : ("CUSTOM" as const),
          skuId: sku?.id,
          skuCode: sku?.sku,
          setId,
          name: setId ? "เซ็ตปีใหม่" : (sku?.sku ?? "เค้กวันเกิด"),
          unitPrice,
          quantity,
          sortOrder,
          components: {
            create: picks.map((pick, index) => ({
              skuId: pick.sku.id,
              groupName: pick.groupName === undefined ? "คุกกี้" : pick.groupName,
              name: `ของ ${pick.sku.sku}`,
              variantLabel: "ชิ้นเล็ก",
              skuCode: pick.sku.sku,
              listPrice: "135.79",
              extraPrice: pick.extraPrice ?? "0",
              quantity: pick.quantity,
              sortOrder: index,
            })),
          },
        })),
      },
      ...data,
    },
  })

const versionOf = async (id: string) => {
  const { status, updatedAt } = await prisma.order.findUniqueOrThrow({ where: { id } })
  return { from: status, updatedAt: updatedAt.toISOString() }
}
const post = async (id: string, body: Body) =>
  (await manager.agent.post(`${ORDERS}/${id}/status`).send(body)) as Answer
const change = async (id: string, to: OrderStatus, extra: Body = {}) =>
  post(id, { ...(await versionOf(id)), to, ...extra })
const ok = async (...args: Parameters<typeof change>) => {
  const res = await change(...args)
  expect(res.status, JSON.stringify(res.body)).toBe(200)
}

const detail = async (id: string) =>
  (await manager.agent.get(`${ORDERS}/${id}`).expect(200)).body.data
const stocksOf = async (...skus: Sku[]) =>
  Promise.all(
    skus.map(
      async ({ id }) => (await prisma.productSku.findUniqueOrThrow({ where: { id } })).stock,
    ),
  )
/** ประวัติสต็อกของออเดอร์ เรียงตามรหัส SKU แล้วตามเวลา */
const movementsOf = async (orderId: string) =>
  (
    await prisma.stockMovement.findMany({
      where: { orderId },
      orderBy: [{ sku: { sku: "asc" } }, { createdAt: "asc" }],
      select: { reason: true, delta: true, sku: { select: { sku: true } } },
    })
  ).map(({ reason, delta, sku }) => [sku.sku, reason, delta])
const skippedOf = async (orderId: string) =>
  (
    await prisma.orderActivity.findMany({
      where: { orderId, type: "STOCK_SKIPPED" },
      orderBy: { createdAt: "asc" },
    })
  ).map(({ note }) => note)
const reservedOf = async (...skus: Sku[]) => {
  const rows = (await manager.agent.get("/api/v1/inventory").expect(200)).body.data as {
    id: string
    reserved: number
  }[]
  return skus.map(({ id }) => rows.find((row) => row.id === id)?.reserved)
}
const deleteSku = ({ id }: Sku) =>
  prisma.productSku.update({ where: { id }, data: { deletedAt: new Date() } })

describe("ยอดจอง", () => {
  it("จำนวนเซ็ต × ที่เลือก รวมทุกกลุ่ม ทุกรายการ และสินค้าเดี่ยว ตัวที่ไม่ได้เลือกไม่ถูกจอง", async () => {
    const { BUTTER, NUT, COCOA } = await createSkus({ BUTTER: 20, NUT: 20, COCOA: 20 })
    const { id: setId } = await createSet([BUTTER, NUT, COCOA])
    await seedOrder([
      {
        setId,
        quantity: 2,
        picks: [
          { sku: BUTTER, quantity: 4 },
          { sku: NUT, quantity: 2 },
          { sku: BUTTER, quantity: 1, groupName: "คุกกี้รอบสอง" },
        ],
      },
      { setId, quantity: 1, picks: [{ sku: NUT, quantity: 6 }] },
      { sku: BUTTER, quantity: 1 },
    ])

    expect(await reservedOf(BUTTER, NUT, COCOA)).toEqual([11, 10, 0])
    const { body } = await manager.agent.get(`/api/v1/inventory/${BUTTER.id}`).expect(200)
    expect(body.data.reserved).toBe(11)
    const sellable = await manager.agent.get(`${ORDERS}/sellable-skus`).expect(200)
    expect(sellable.body.data).toContainEqual(expect.objectContaining({ id: NUT.id, reserved: 10 }))
    const set = (await manager.agent.get(`${SETS}/${setId}`).expect(200)).body.data
    expect(set.groups[0].options.map(({ reserved }: Body) => reserved)).toEqual([11, 10, 0])
  })

  it("นับเฉพาะออเดอร์ที่ยังไม่ตัดสต็อก", async () => {
    const { BUTTER } = await createSkus({ BUTTER: 5 })
    const { id: setId } = await createSet([BUTTER])
    const statuses = [
      "PENDING",
      "CONFIRMED",
      "IN_PRODUCTION",
      "READY",
      "COMPLETED",
      "CANCELLED",
    ] as const
    for (const [index, status] of statuses.entries()) {
      const picks = [{ sku: BUTTER, quantity: 2 }]
      await seedOrder([{ setId, quantity: 10 ** index, picks }], { status })
    }
    expect(await reservedOf(BUTTER)).toEqual([222])
  })
})

describe("ตัดและคืนสต็อก", () => {
  /** 2 เซ็ตที่เลือก BUTTER 4 กับ NUT 2 และ BUTTER เดี่ยว 1 */
  const seedExample = async (stocks: Partial<Record<"BUTTER" | "NUT" | "COCOA", number>> = {}) => {
    const skus = await createSkus({ BUTTER: 20, NUT: 20, COCOA: 20, ...stocks })
    const { BUTTER, NUT, COCOA } = skus
    const { id: setId } = await createSet([BUTTER, NUT, COCOA])
    const { id } = await seedOrder([
      {
        setId,
        quantity: 2,
        picks: [
          { sku: BUTTER, quantity: 4 },
          { sku: NUT, quantity: 2 },
        ],
      },
      { sku: BUTTER, quantity: 1 },
    ])
    return { id, setId, BUTTER, NUT, COCOA }
  }

  it("รวมกับสินค้าเดี่ยวเป็นประวัติแถวเดียวต่อ SKU ย้อนแล้วคืนครบ และตัดใหม่ได้", async () => {
    const { id, BUTTER, NUT, COCOA } = await seedExample()
    await ok(id, "READY")
    expect(await movementsOf(id)).toEqual([
      ["BUTTER", "SALE", -9],
      ["NUT", "SALE", -4],
    ])
    expect(await stocksOf(BUTTER, NUT, COCOA)).toEqual([11, 16, 20])
    expect(await reservedOf(BUTTER, NUT)).toEqual([0, 0])

    await ok(id, "IN_PRODUCTION", { reason: "แต่งใหม่" })
    expect(await stocksOf(BUTTER, NUT, COCOA)).toEqual([20, 20, 20])
    expect(await reservedOf(BUTTER, NUT)).toEqual([9, 4])
    await ok(id, "READY")
    expect(await stocksOf(BUTTER, NUT, COCOA)).toEqual([11, 16, 20])
  })

  it.each([
    ["RETURN", [20, 20, 20], [["RETURN", 9]], [["RETURN", 4]]],
    [
      "DAMAGED",
      [11, 16, 20],
      [
        ["RETURN", 9],
        ["DAMAGED", -9],
      ],
      [
        ["RETURN", 4],
        ["DAMAGED", -4],
      ],
    ],
  ])("ยกเลิกแบบ %s", async (stock, stocks, butter, nut) => {
    const { id, BUTTER, NUT, COCOA } = await seedExample()
    await ok(id, "READY")
    await ok(id, "CANCELLED", { reason: "ลูกค้าไม่มา", stock })
    expect(await stocksOf(BUTTER, NUT, COCOA)).toEqual(stocks)
    expect(await movementsOf(id)).toEqual([
      ["BUTTER", "SALE", -9],
      ...butter.map((row) => ["BUTTER", ...row]),
      ["NUT", "SALE", -4],
      ...nut.map((row) => ["NUT", ...row]),
    ])
  })

  it("SKU เดียวกันในสองกลุ่ม และสองรายการของเซ็ตเดียวกันที่เลือกต่างกัน", async () => {
    const { A, B } = await createSkus({ A: 20, B: 20 })
    const { id: setId } = await createSet([A, B])
    const { id } = await seedOrder([
      {
        setId,
        quantity: 3,
        picks: [
          { sku: A, quantity: 1 },
          { sku: A, quantity: 2, groupName: "รอบสอง" },
        ],
      },
      {
        setId,
        quantity: 2,
        picks: [
          { sku: A, quantity: 1 },
          { sku: B, quantity: 2 },
        ],
      },
    ])
    await ok(id, "READY")
    expect(await movementsOf(id)).toEqual([
      ["A", "SALE", -11],
      ["B", "SALE", -4],
    ])
  })

  it("รวมแล้วขาดชิ้นเดียว ไม่มีอะไรถูกตัด และบอกชื่อกับจำนวนที่ขาด", async () => {
    const { id, BUTTER, NUT } = await seedExample({ BUTTER: 8 })
    const step = (await detail(id)).statusSteps.find(({ to }: Step) => to === "READY")
    expect(step.isAllowed).toBe(false)

    const res = await change(id, "READY")
    expect([res.status, res.body.message]).toEqual([409, step.blockers.join(" ")])
    expect(res.body.message).toContain("BUTTER ขาด 1 ชิ้น (ต้องใช้ 9 มี 8)")
    expect(res.body.message).not.toContain("NUT")
    expect(await movementsOf(id)).toEqual([])
    expect(await stocksOf(BUTTER, NUT)).toEqual([8, 20])
    expect((await versionOf(id)).from).toBe("CONFIRMED")
  })

  it("SKU ที่เลือกถูกลบก่อนตัด ข้ามเฉพาะตัวนั้นและบันทึกไว้", async () => {
    const { id, BUTTER, NUT } = await seedExample()
    await deleteSku(NUT)
    await ok(id, "READY")
    expect(await movementsOf(id)).toEqual([["BUTTER", "SALE", -9]])
    expect(await stocksOf(BUTTER, NUT)).toEqual([11, 20])
    expect(await skippedOf(id)).toEqual(["ไม่ได้ตัด ของ NUT (ชิ้นเล็ก) NUT 4 ชิ้น"])
  })

  it("SKU ที่เลือกถูกลบหลังตัด คืนเฉพาะตัวที่ยังอยู่และบันทึกไว้", async () => {
    const { id, BUTTER, NUT } = await seedExample()
    await ok(id, "READY")
    await deleteSku(NUT)
    await ok(id, "CANCELLED", { reason: "ลูกค้าไม่มา", stock: "RETURN" })
    expect(await stocksOf(BUTTER, NUT)).toEqual([20, 16])
    expect(await skippedOf(id)).toEqual(["ไม่ได้คืน ของ NUT (ชิ้นเล็ก) NUT 4 ชิ้น"])
  })

  it("ส่งคำขอเดิมซ้ำ ตัดครั้งเดียว", async () => {
    const { id, BUTTER, NUT } = await seedExample()
    const body = { ...(await versionOf(id)), to: "READY" }
    const answers = [await post(id, body), await post(id, body)]
    expect(answers.map(({ status }) => status)).toEqual([200, 200])
    expect(await stocksOf(BUTTER, NUT)).toEqual([11, 16])
    expect(await movementsOf(id)).toHaveLength(2)
  })

  it("แก้แล้วลบเซ็ต ยอดจองและจำนวนที่ตัดของออเดอร์เดิมไม่เปลี่ยน", async () => {
    const { id, setId, BUTTER, NUT, COCOA } = await seedExample()
    const { updatedAt } = (await manager.agent.get(`${SETS}/${setId}`).expect(200)).body.data
    await manager.agent
      .put(`${SETS}/${setId}`)
      .send({
        name: "เซ็ตใหม่",
        description: null,
        imagePath: null,
        price: "700.00",
        status: "ACTIVE",
        updatedAt,
        groups: [
          {
            name: null,
            pickCount: 9,
            maxPerOption: null,
            options: [{ skuId: COCOA.id, extraPrice: "0", defaultQuantity: 0 }],
          },
        ],
      })
      .expect(200)
    expect(await reservedOf(BUTTER, NUT, COCOA)).toEqual([9, 4, 0])
    await manager.agent.delete(`${SETS}/${setId}`).expect(204)
    expect(await reservedOf(BUTTER, NUT, COCOA)).toEqual([9, 4, 0])

    await ok(id, "READY")
    expect(await stocksOf(BUTTER, NUT, COCOA)).toEqual([11, 16, 20])
  })

  it(
    "เซ็ตกับสินค้าเดี่ยวแย่งของชุดสุดท้าย SKU สลับลำดับกัน สำเร็จออเดอร์เดียวและไม่รอกันเป็นวง",
    { timeout: ROUNDS_TIMEOUT },
    async () => {
      const { A, B } = await createSkus({ A: 2, B: 2 })
      const { id: setId } = await createSet([A, B])
      for (let round = 0; round < 5; round++) {
        await prisma.productSku.updateMany({ data: { stock: 2 } })
        const inSet = await seedOrder([
          {
            setId,
            quantity: 2,
            picks: [
              { sku: B, quantity: 1 },
              { sku: A, quantity: 1 },
            ],
          },
        ])
        const single = await seedOrder([
          { sku: A, quantity: 2 },
          { sku: B, quantity: 2 },
        ])
        const answers = await Promise.all([inSet, single].map(({ id }) => change(id, "READY")))
        expect(answers.map(({ status }) => status).sort()).toEqual([200, 409])
        const refused = answers.find(({ status }) => status === 409)
        expect(refused?.body.message).toContain("สต็อกไม่พอ")
        expect(await stocksOf(A, B)).toEqual([0, 0])
      }
    },
  )
})

describe("หน้าออเดอร์", () => {
  it("รายการเซ็ตมีของที่เลือกตามกลุ่มกับราคาที่บวก รายการอื่นว่าง", async () => {
    const { CAKE, NUT } = await createSkus({ CAKE: 5, NUT: 5 })
    const { id: setId } = await createSet([CAKE, NUT])
    const { id } = await seedOrder([
      {
        setId,
        quantity: 2,
        unitPrice: "610.00",
        picks: [
          { sku: CAKE, quantity: 1, groupName: null },
          { sku: NUT, quantity: 2, extraPrice: "10" },
        ],
      },
      { sku: CAKE, quantity: 1 },
      { quantity: 1 },
    ])

    const { items } = await detail(id)
    expect(items[0]).toMatchObject({
      type: "SET",
      setId,
      skuId: null,
      name: "เซ็ตปีใหม่",
      unitPrice: "610.00",
      lineTotal: "1220.00",
    })
    expect(items[0].components).toEqual([
      {
        skuId: CAKE.id,
        available: 5,
        groupName: null,
        name: "ของ CAKE",
        variantLabel: "ชิ้นเล็ก",
        quantity: 1,
        extraPrice: "0.00",
      },
      {
        skuId: NUT.id,
        available: 5,
        groupName: "คุกกี้",
        name: "ของ NUT",
        variantLabel: "ชิ้นเล็ก",
        quantity: 2,
        extraPrice: "10.00",
      },
    ])
    expect(items.slice(1)).toMatchObject([
      { setId: null, components: [] },
      { setId: null, components: [] },
    ])
  })

  it("ที่เหลือขายคิดจากของที่เลือก และไม่นับยอดจองของออเดอร์นี้เอง", async () => {
    const { A, B } = await createSkus({ A: 20, B: 9 })
    const { id: setId } = await createSet([A, B])
    await seedOrder([{ setId, quantity: 1, picks: [{ sku: A, quantity: 3 }] }])
    const { id } = await seedOrder([
      {
        setId,
        quantity: 2,
        picks: [
          { sku: A, quantity: 2 },
          { sku: B, quantity: 1 },
          { sku: B, quantity: 1, groupName: "รอบสอง" },
        ],
      },
      { sku: A, quantity: 1 },
      { quantity: 1 },
    ])
    const salesOf = async () => (await detail(id)).items.map(({ sale }: Body) => sale)
    // A เหลือ 17 ได้ 8 เซ็ต แต่ B เหลือ 9 ได้ 4 เซ็ต
    expect(await salesOf()).toEqual([
      { available: 4, maxQuantity: null, canChange: true },
      { available: 17, maxQuantity: null, canChange: false },
      null,
    ])

    await prisma.productSku.update({ where: { id: B.id }, data: { status: "INACTIVE" } })
    expect(await salesOf()).toMatchObject([{ maxQuantity: 2 }, { maxQuantity: null }, null])
    await prisma.productSku.update({ where: { id: B.id }, data: { status: "ACTIVE" } })
    for (const data of [{ status: "INACTIVE" as const }, { deletedAt: new Date() }]) {
      await prisma.productSet.update({
        where: { id: setId },
        data: { status: "ACTIVE", deletedAt: null, ...data },
      })
      expect(await salesOf()).toMatchObject([{ maxQuantity: 2 }, { maxQuantity: null }, null])
    }
  })
})

describe("งานผลิต", () => {
  it("มีของที่เลือกพร้อมจำนวนต่อเซ็ต ไม่มีราคา ราคาที่บวก หรือรหัส SKU", async () => {
    const { NUT, BUTTER } = await createSkus({ NUT: 9, BUTTER: 9 })
    const { id: setId } = await createSet([NUT, BUTTER])
    const { id } = await seedOrder([
      {
        setId,
        quantity: 2,
        unitPrice: "624.68",
        picks: [
          { sku: NUT, quantity: 1, extraPrice: "24.68" },
          { sku: BUTTER, quantity: 2 },
          { sku: NUT, quantity: 2, groupName: "รอบสอง" },
        ],
      },
      { quantity: 1 },
    ])
    const list = (await kitchen.agent.get(TICKETS).query({ view: "all" }).expect(200)).body
    const ticket = (await kitchen.agent.get(`${TICKETS}/${id}`).expect(200)).body

    for (const { items } of [list.data[0], ticket.data]) {
      expect(items[0]).toMatchObject({ type: "SET", name: "เซ็ตปีใหม่", quantity: 2 })
      // SKU เดียวกันจากสองกลุ่มรวมเป็นบรรทัดเดียว ครัวจึงเห็นจำนวนที่ต้องเตรียมจริง
      expect(items[0].components).toEqual([
        { name: "ของ NUT", variantLabel: "ชิ้นเล็ก", quantity: 3 },
        { name: "ของ BUTTER", variantLabel: "ชิ้นเล็ก", quantity: 2 },
      ])
      expect(items[1].components).toEqual([])
    }
    const text = JSON.stringify([list, ticket.data.items])
    for (const secret of ["624.68", "24.68", "135.79", setId, NUT.id, BUTTER.id, "skuCode"]) {
      expect(text, secret).not.toContain(secret)
    }
  })

  it("มีแต่เซ็ต ครัวข้ามขั้นผลิตได้และตัดของที่เลือก ตัวกรองเค้กสั่งทำไม่รวมเซ็ต", async () => {
    const { NUT } = await createSkus({ NUT: 9 })
    const { id: setId } = await createSet([NUT])
    const line = { setId, quantity: 2, picks: [{ sku: NUT, quantity: 3 }] }
    const { id } = await seedOrder([line])
    const withCake = await seedOrder([line, { quantity: 1 }])

    const { body } = await kitchen.agent.get(TICKETS).query({ view: "all", customOnly: true })
    expect(body.data.map((ticket: Body) => ticket.id)).toEqual([withCake.id])

    const { steps } = (await kitchen.agent.get(`${TICKETS}/${id}`).expect(200)).body.data
    expect(steps.find(({ to }: Step) => to === "READY")).toMatchObject({
      isPrimary: true,
      isAllowed: true,
    })
    await kitchen.agent
      .post(`${TICKETS}/${id}/status`)
      .send({ ...(await versionOf(id)), to: "READY" })
      .expect(200)
    expect(await stocksOf(NUT)).toEqual([3])
  })
})
