import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import type { OrderStatus, Prisma } from "../generated/prisma/client"
import { createSku, login, prisma, resetShop, ROUNDS_TIMEOUT, waitUntilBlocked } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Body = Record<string, unknown>
type Answer = { status: number; body: { data: Body; message: string; errors?: Body[] } }
type Step = { to: OrderStatus; isAllowed: boolean; blockers: string[]; needs: string[] } & Body

const PATH = "/api/v1/orders"

let staff: Session
let manager: Session
let otherStaff: Session
let kitchen: Session

beforeAll(async () => {
  staff = await login("STAFF")
  manager = await login("MANAGER")
  otherStaff = await login("STAFF")
  kitchen = await login("KITCHEN")
})
beforeEach(async () => {
  await resetShop()
})

type Line = { sku?: { id: string; sku: string }; quantity: number }

/** จ่ายครบแล้ว จึงไม่ติดเรื่องเงิน บรรทัดที่ไม่มี sku คือเค้กสั่งทำ */
const seedOrder = (lines: Line[] = [], data: Partial<Prisma.OrderUncheckedCreateInput> = {}) =>
  prisma.order.create({
    data: {
      requestId: randomUUID(),
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: new Date("2027-01-15T09:00:00Z"),
      itemsTotal: "1000",
      total: "1000",
      receivedAmount: "1000",
      createdById: staff.userId,
      items: {
        create: lines.map(({ sku, quantity }, sortOrder) => ({
          type: sku ? ("SKU" as const) : ("CUSTOM" as const),
          skuId: sku?.id,
          skuCode: sku?.sku,
          name: "เค้ก",
          unitPrice: "1",
          quantity,
          sortOrder,
        })),
      },
      ...data,
    },
  })

const versionOf = async (id: string) => {
  const { status, updatedAt } = await prisma.order.findUniqueOrThrow({ where: { id } })
  return { from: status, updatedAt: updatedAt.toISOString() }
}
const post = async (id: string, body: Body, session = manager) =>
  (await session.agent.post(`${PATH}/${id}/status`).send(body)) as Answer
/** ส่งจากหน้าที่เพิ่งโหลด */
const change = async (id: string, to: OrderStatus, extra: Body = {}, session = manager) =>
  post(id, { ...(await versionOf(id)), to, ...extra }, session)
const ok = async (...args: Parameters<typeof change>) => {
  const res = await change(...args)
  expect(res.status, JSON.stringify(res.body)).toBe(200)
  return res.body.data
}

const detail = async (id: string, session = manager) =>
  (await session.agent.get(`${PATH}/${id}`).expect(200)).body.data
const stepOf = async (id: string, to: OrderStatus, session = manager): Promise<Step> =>
  (await detail(id, session)).statusSteps.find((step: Step) => step.to === to)
const stockOf = async (skuId: string) =>
  (await prisma.productSku.findUniqueOrThrow({ where: { id: skuId } })).stock
const movementsOf = async (orderId: string) =>
  (await prisma.stockMovement.findMany({ where: { orderId }, orderBy: { createdAt: "asc" } })).map(
    ({ reason, delta }) => [reason, delta],
  )
const activitiesOf = async (orderId: string) =>
  (await prisma.orderActivity.findMany({ where: { orderId }, orderBy: { createdAt: "asc" } })).map(
    ({ type, fromStatus, toStatus, note }) => [type, fromStatus, toStatus, note],
  )
const snapshot = async (id: string) => ({
  order: await prisma.order.findUnique({ where: { id } }),
  activities: await activitiesOf(id),
  movements: await movementsOf(id),
})
const createSkus = async (codes: string[], stock: number) => {
  const skus = []
  for (const code of codes) skus.push(await createSku(stock, code))
  return skus
}
const deleteSku = (id: string) =>
  prisma.productSku.update({ where: { id }, data: { deletedAt: new Date() } })

/** สต็อกตั้งต้นใส่ตรง ๆ จึงไม่มีรายการ INITIAL ผลรวมของประวัติต้องเท่ากับส่วนต่างจากตอนตั้งต้น */
const expectHistoryMatches = async (skuId: string, initialStock: number) => {
  const movements = await prisma.stockMovement.findMany({
    where: { skuId },
    orderBy: { createdAt: "asc" },
  })
  const stock = await stockOf(skuId)
  expect(movements.reduce((sum, { delta }) => sum + delta, initialStock)).toBe(stock)
  expect(movements.at(-1)?.stockAfter ?? initialStock).toBe(stock)
}

const lockOrderRow = (tx: Prisma.TransactionClient, id: string) =>
  tx.$queryRaw`SELECT id FROM "order" WHERE id = ${id}::uuid FOR UPDATE`
/** ให้ทุกคำขอไปรอล็อกของออเดอร์พร้อมกัน แล้วค่อยปล่อย */
const raceOn = async (orderId: string, sends: (() => Promise<Answer>)[]) => {
  let sent: Promise<Answer>[] = []
  await prisma.$transaction(async (tx) => {
    await lockOrderRow(tx, orderId)
    sent = sends.map((send) => send())
    await waitUntilBlocked(sends.length)
  })
  return Promise.all(sent)
}

describe("พาออเดอร์ไปถึงสำเร็จ", () => {
  it("ผ่านครบทุกขั้น ตัดสต็อกตอนพร้อมส่ง บันทึกประวัติ และเวอร์ชันของออเดอร์เปลี่ยนทุกครั้ง", async () => {
    const sku = await createSku(5)
    const { id, number } = await seedOrder([{ sku, quantity: 2 }, { quantity: 1 }])

    const versions = [(await versionOf(id)).updatedAt]
    for (const to of ["CONFIRMED", "IN_PRODUCTION", "READY", "COMPLETED"] as const) {
      expect(await stockOf(sku.id)).toBe(to === "COMPLETED" ? 3 : 5)
      const saved = await ok(id, to, {}, staff)
      const { updatedAt } = await versionOf(id)
      expect(saved).toEqual({ id, status: to, updatedAt })
      versions.push(updatedAt)
    }

    expect([...new Set(versions)].sort()).toEqual(versions)
    expect(await activitiesOf(id)).toEqual([
      ["STATUS_CHANGED", "PENDING", "CONFIRMED", null],
      ["STATUS_CHANGED", "CONFIRMED", "IN_PRODUCTION", null],
      ["STATUS_CHANGED", "IN_PRODUCTION", "READY", null],
      ["STATUS_CHANGED", "READY", "COMPLETED", null],
    ])
    expect(await prisma.stockMovement.findMany({ where: { orderId: id } })).toMatchObject([
      {
        skuId: sku.id,
        delta: -2,
        stockAfter: 3,
        reason: "SALE",
        note: `ออเดอร์ #${number}`,
        createdById: staff.userId,
      },
    ])
    await expectHistoryMatches(sku.id, 5)
    expect((await detail(id)).statusSteps).toEqual([])
  })

  it("SKU ที่ซ้ำหลายบรรทัดรวมจำนวนก่อนตัด", async () => {
    const sku = await createSku(5)
    const enough = await seedOrder(
      [
        { sku, quantity: 2 },
        { sku, quantity: 3 },
      ],
      { status: "CONFIRMED" },
    )
    await ok(enough.id, "READY")
    expect(await movementsOf(enough.id)).toEqual([["SALE", -5]])
    expect(await stockOf(sku.id)).toBe(0)
  })
})

describe("ใครทำอะไรได้", () => {
  type Row = [OrderStatus, OrderStatus, "edit" | "manage", boolean]
  const rows: Row[] = [
    ["PENDING", "CONFIRMED", "edit", false],
    ["CONFIRMED", "IN_PRODUCTION", "edit", false],
    ["CONFIRMED", "READY", "edit", false],
    ["IN_PRODUCTION", "READY", "edit", false],
    ["READY", "COMPLETED", "edit", false],
    ["CONFIRMED", "PENDING", "edit", true],
    ["IN_PRODUCTION", "CONFIRMED", "manage", true],
    ["READY", "IN_PRODUCTION", "manage", true],
    ["PENDING", "CANCELLED", "edit", true],
    ["CONFIRMED", "CANCELLED", "edit", true],
    ["IN_PRODUCTION", "CANCELLED", "manage", true],
    ["READY", "CANCELLED", "manage", true],
  ]

  it.each(rows)("%s ไป %s ระดับ %s", async (from, to, level, needsReason) => {
    const { id } = await seedOrder([], { status: from })
    const reason = needsReason ? { reason: "ลูกค้าขอเปลี่ยน" } : {}

    expect((await change(id, to, reason, kitchen)).status).toBe(403)
    expect((await stepOf(id, to, staff)).isAllowed).toBe(level === "edit")
    if (level === "manage") {
      const before = await snapshot(id)
      expect((await change(id, to, reason, staff)).status).toBe(403)
      expect(await snapshot(id)).toEqual(before)
    }
    const actor = level === "edit" ? staff : manager
    if (needsReason) {
      const res = await change(id, to, {}, actor)
      expect(res.status).toBe(400)
      expect(res.body.errors).toEqual([{ field: "reason", message: expect.any(String) }])
    }
    await ok(id, to, reason, actor)
    expect(await activitiesOf(id)).toEqual([
      ["STATUS_CHANGED", from, to, needsReason ? "ลูกค้าขอเปลี่ยน" : null],
    ])
  })

  it("ข้ามขั้นที่ไม่มีในตาราง หรือเปลี่ยนหลังจบแล้ว ตอบ 409", async () => {
    for (const [status, to] of [
      ["PENDING", "COMPLETED"],
      ["PENDING", "PENDING"],
      ["COMPLETED", "READY"],
      ["CANCELLED", "PENDING"],
    ] as const) {
      const { id } = await seedOrder([], { status })
      expect((await change(id, to, { reason: "ก" })).status).toBe(409)
      expect((await versionOf(id)).from).toBe(status)
    }
  })

  it("รูปแบบคำขอผิดตอบ 400 และไม่พบออเดอร์ตอบ 404", async () => {
    const { id } = await seedOrder()
    const valid = { ...(await versionOf(id)), to: "CANCELLED", reason: "ก" }
    for (const extra of [
      { from: undefined },
      { updatedAt: undefined },
      { to: "SHIPPED" },
      { reason: " \u200b" },
      { reason: "ก".repeat(201) },
      { stock: "SALE" },
      { to: "CONFIRMED", stock: "RETURN" },
      { role: "ADMIN" },
    ]) {
      expect((await post(id, { ...valid, ...extra })).status, JSON.stringify(extra)).toBe(400)
    }
    expect((await post(randomUUID(), valid)).status).toBe(404)
  })
})

describe("เงิน", () => {
  it("มัดจำไม่ครบ พนักงานได้ 403 ผู้จัดการต้องมีเหตุผล และสลิปที่รอตรวจไม่นับ", async () => {
    const { id } = await seedOrder([], { receivedAmount: "499.99" })
    await prisma.payment.create({
      data: {
        requestId: randomUUID(),
        orderId: id,
        kind: "RECEIPT",
        method: "TRANSFER",
        status: "PENDING",
        amount: "500",
        slipPath: `slips/${randomUUID()}.webp`,
        createdById: staff.userId,
      },
    })

    const refused = await change(id, "CONFIRMED", { reason: "ก" }, staff)
    expect(refused.status).toBe(403)
    expect(refused.body.message).toContain("฿0.01")
    expect(refused.body.message).toContain("รอตรวจ ฿500.00")
    expect((await change(id, "CONFIRMED")).status).toBe(400)
    await ok(id, "CONFIRMED", { reason: "ลูกค้าประจำ" })
    expect(await activitiesOf(id)).toEqual([
      ["STATUS_CHANGED", "PENDING", "CONFIRMED", "ลูกค้าประจำ"],
    ])
  })

  it("ส่งมอบทั้งที่ค้างเงินต้องเป็นผู้จัดการและมีเหตุผล แล้วยังรับเงินทีหลังได้", async () => {
    const { id } = await seedOrder([], { status: "READY", receivedAmount: "600" })
    expect((await change(id, "COMPLETED", { reason: "ก" }, staff)).status).toBe(403)
    expect((await change(id, "COMPLETED")).status).toBe(400)
    await ok(id, "COMPLETED", { reason: "จ่ายสิ้นเดือน" })

    expect((await detail(id)).money.outstanding).toBe("400.00")
    await staff.agent
      .post("/api/v1/payments")
      .send({ requestId: randomUUID(), orderId: id, method: "CASH", amount: "400" })
      .expect(201)
  })
})

describe("สต็อกไม่พอ", () => {
  it("ไม่มีอะไรเปลี่ยนเลย และบอกทุก SKU ที่ขาดพร้อมจำนวน", async () => {
    const skus = [await createSku(9, "FULL"), await createSku(1, "LOW"), await createSku(0, "NONE")]
    const { id } = await seedOrder(
      [
        { sku: skus[0], quantity: 1 },
        { sku: skus[1], quantity: 2 },
        { sku: skus[1], quantity: 2 },
        { sku: skus[2], quantity: 2 },
      ],
      { status: "IN_PRODUCTION" },
    )
    const step = await stepOf(id, "READY", staff)
    expect(step.isAllowed).toBe(false)
    const before = await snapshot(id)

    const res = await change(id, "READY", {}, staff)

    expect(res.status).toBe(409)
    expect(res.body.message).toBe(step.blockers.join(" "))
    expect(res.body.message).toContain("LOW ขาด 3 ชิ้น")
    expect(res.body.message).toContain("NONE ขาด 2 ชิ้น")
    expect(res.body.message).not.toContain("FULL")
    expect(await snapshot(id)).toEqual(before)
    expect(await Promise.all(skus.map((sku) => stockOf(sku.id)))).toEqual([9, 1, 0])
  })
})

describe("ย้อนและยกเลิก", () => {
  it("พร้อมส่ง ย้อน พร้อมส่งอีกครั้ง แล้วยกเลิก สต็อกกลับมาเท่าเดิม", async () => {
    const [a, b] = [await createSku(5, "A"), await createSku(4, "B")]
    const { id } = await seedOrder(
      [
        { sku: a, quantity: 2 },
        { sku: b, quantity: 4 },
        { sku: a, quantity: 1 },
      ],
      { status: "IN_PRODUCTION" },
    )
    await ok(id, "READY")
    expect([await stockOf(a.id), await stockOf(b.id)]).toEqual([2, 0])
    await ok(id, "IN_PRODUCTION", { reason: "แต่งหน้าใหม่" })
    expect([await stockOf(a.id), await stockOf(b.id)]).toEqual([5, 4])
    await ok(id, "READY")
    await ok(id, "CANCELLED", { reason: "ลูกค้าไม่มารับ", stock: "RETURN" })

    expect([await stockOf(a.id), await stockOf(b.id)]).toEqual([5, 4])
    await expectHistoryMatches(a.id, 5)
    await expectHistoryMatches(b.id, 4)
    expect((await movementsOf(id)).filter(([reason]) => reason === "RETURN")).toHaveLength(4)
  })

  it("ของเสียบันทึกคืนก่อนแล้วตามด้วยเสียหาย สต็อกไม่กลับมา", async () => {
    const sku = await createSku(5)
    const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "CONFIRMED" })
    await ok(id, "READY")
    await ok(id, "CANCELLED", { reason: "เค้กล้ม", stock: "DAMAGED" })

    expect(await movementsOf(id)).toEqual([
      ["SALE", -2],
      ["RETURN", 2],
      ["DAMAGED", -2],
    ])
    expect(await stockOf(sku.id)).toBe(3)
    await expectHistoryMatches(sku.id, 5)
  })

  it("SKU เดียวกันสองบรรทัดรวมแล้วคืนเกินจำนวนสูงสุด หน้าเว็บรู้ก่อนกด และคำตอบบอกชื่อ SKU", async () => {
    const sku = await createSku(4, "FULL")
    const line = { sku, quantity: 2 }
    const { id } = await seedOrder([line, line], { status: "CONFIRMED" })
    await ok(id, "READY")
    // คืนทีละบรรทัดไม่เกิน แต่รวมสองบรรทัดเกิน
    await prisma.productSku.update({ where: { id: sku.id }, data: { stock: 999_997 } })
    const before = await snapshot(id)

    for (const to of ["IN_PRODUCTION", "CANCELLED"] as const) {
      const step = await stepOf(id, to)
      expect(step.isAllowed).toBe(false)
      expect(step.blockers.join()).toContain("FULL")
      const extra = to === "CANCELLED" ? { stock: "DAMAGED" } : {}
      const res = await change(id, to, { reason: "ก", ...extra })
      expect([res.status, res.body.message]).toEqual([409, step.blockers.join(" ")])
    }
    expect(await snapshot(id)).toEqual(before)

    await prisma.productSku.update({ where: { id: sku.id }, data: { stock: 999_996 } })
    await ok(id, "CANCELLED", { reason: "ก", stock: "RETURN" })
    expect(await stockOf(sku.id)).toBe(1_000_000)
  })

  it("ตัดสต็อกแล้วต้องเลือก ยังไม่ตัดไม่ถาม", async () => {
    const sku = await createSku(5)
    const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "CONFIRMED" })
    expect((await stepOf(id, "CANCELLED")).needs).toEqual(["REASON"])
    await ok(id, "READY")
    expect((await stepOf(id, "CANCELLED")).needs).toEqual(["REASON", "STOCK_CHOICE"])

    const res = await change(id, "CANCELLED", { reason: "ก" })
    expect(res.status).toBe(400)
    expect(res.body.errors).toEqual([{ field: "stock", message: expect.any(String) }])
    expect(await stockOf(sku.id)).toBe(3)
  })

  it("ยกเลิกก่อนตัดสต็อก ไม่แตะสต็อก", async () => {
    const sku = await createSku(5)
    const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "IN_PRODUCTION" })
    await ok(id, "CANCELLED", { reason: "ลูกค้าเปลี่ยนใจ" })
    expect(await movementsOf(id)).toEqual([])
    expect(await stockOf(sku.id)).toBe(5)
  })

  it("ออเดอร์ที่ยกเลิกแล้วทำได้แค่เพิ่มบันทึกและคืนเงิน", async () => {
    const { id } = await seedOrder([], { receivedAmount: "700" })
    expect(await stepOf(id, "CANCELLED")).toMatchObject({ amountToReturn: "700.00" })
    await ok(id, "CANCELLED", { reason: "ลูกค้าเปลี่ยนใจ" })
    expect((await detail(id)).money).toMatchObject({
      amountToReturn: "700.00",
      actions: ["REFUND"],
    })

    await staff.agent
      .post(`${PATH}/${id}/notes`)
      .send({ requestId: randomUUID(), note: "โทรแจ้งแล้ว", customerId: null })
      .expect(201)
    const money = { orderId: id, method: "CASH", amount: "700", reason: "ยกเลิก" }
    await manager.agent
      .post("/api/v1/payments/refunds")
      .send({ requestId: randomUUID(), ...money })
      .expect(201)
    await manager.agent
      .post("/api/v1/payments")
      .send({ requestId: randomUUID(), ...money })
      .expect(409)
    expect((await detail(id)).statusSteps).toEqual([])
  })
})

describe("SKU ที่ถูกลบหลังรับออเดอร์", () => {
  it("พร้อมส่งได้โดยตัดเฉพาะ SKU ที่ยังอยู่ และบันทึกไว้ในประวัติ", async () => {
    const [kept, gone] = [await createSku(5, "KEPT"), await createSku(5, "GONE")]
    const { id } = await seedOrder(
      [
        { sku: kept, quantity: 1 },
        { sku: gone, quantity: 2 },
      ],
      { status: "CONFIRMED" },
    )
    await deleteSku(gone.id)
    await ok(id, "READY")

    expect([await stockOf(kept.id), await stockOf(gone.id)]).toEqual([4, 5])
    expect((await activitiesOf(id)).filter(([type]) => type === "STOCK_SKIPPED")).toEqual([
      ["STOCK_SKIPPED", null, null, expect.stringContaining("GONE 2 ชิ้น")],
    ])

    await ok(id, "CANCELLED", { reason: "ก", stock: "RETURN" })
    expect([await stockOf(kept.id), await stockOf(gone.id)]).toEqual([5, 5])
    expect((await activitiesOf(id)).filter(([type]) => type === "STOCK_SKIPPED")).toHaveLength(1)
  })

  it("สินค้าถูกลบหลังตัดสต็อก ยกเลิกได้โดยไม่ต้องเลือก และไม่คืนสต็อก", async () => {
    const sku = await createSku(5)
    const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "CONFIRMED" })
    await ok(id, "READY")
    await prisma.product.update({ where: { id: sku.productId }, data: { deletedAt: new Date() } })

    expect((await stepOf(id, "CANCELLED")).needs).toEqual(["REASON"])
    await ok(id, "CANCELLED", { reason: "ก" })
    expect(await movementsOf(id)).toEqual([["SALE", -2]])
    expect((await activitiesOf(id)).map(([type]) => type)).toContain("STOCK_SKIPPED")
  })

  it("ลบระหว่างย้อน แล้วเพิ่มกลับ ยกเลิกคืนเฉพาะที่ตัดครั้งล่าสุด", async () => {
    const sku = await createSku(5)
    const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "CONFIRMED" })
    await ok(id, "READY")
    await deleteSku(sku.id)
    await ok(id, "IN_PRODUCTION", { reason: "ก" })
    // ฟอร์มสินค้าเพิ่มตัวเลือกเดิมกลับด้วยจำนวนที่นับใหม่
    await prisma.productSku.update({ where: { id: sku.id }, data: { deletedAt: null, stock: 9 } })
    await ok(id, "READY")
    expect(await stockOf(sku.id)).toBe(7)

    await ok(id, "CANCELLED", { reason: "ก", stock: "RETURN" })
    expect(await stockOf(sku.id)).toBe(9)
  })
})

describe("ข้อมูลที่หน้าเว็บเห็นเก่าแล้ว และการส่งซ้ำ", () => {
  it("คนอื่นเปลี่ยนสถานะไปแล้วตอบ 409 และบอกสถานะล่าสุด", async () => {
    const { id } = await seedOrder()
    const seen = await versionOf(id)
    await ok(id, "CONFIRMED", {}, otherStaff)
    const before = await snapshot(id)

    const res = await post(id, { ...seen, to: "CONFIRMED" }, staff)
    expect(res.status).toBe(409)
    expect(res.body.message).toContain("ยืนยันแล้ว")
    expect(await snapshot(id)).toEqual(before)
  })

  it("สถานะเดิมแต่ออเดอร์ถูกแก้ไประหว่างนั้น ตอบ 409", async () => {
    const { id } = await seedOrder()
    const seen = await versionOf(id)
    await prisma.order.update({ where: { id }, data: { instructions: "เลื่อนเวลา" } })
    expect((await post(id, { ...seen, to: "CONFIRMED" })).status).toBe(409)
  })

  it("รับเงินและเพิ่มบันทึกระหว่างนั้น ไม่ทำให้ข้อมูลเก่า", async () => {
    const { id } = await seedOrder([], { receivedAmount: "500" })
    const seen = await versionOf(id)
    await staff.agent
      .post("/api/v1/payments")
      .send({ requestId: randomUUID(), orderId: id, method: "CASH", amount: "500" })
      .expect(201)
    await staff.agent
      .post(`${PATH}/${id}/notes`)
      .send({ requestId: randomUUID(), note: "ก", customerId: null })
      .expect(201)
    expect((await post(id, { ...seen, to: "CONFIRMED" })).status).toBe(200)
  })

  it("ส่งคำขอเดิมซ้ำหลังคำตอบหาย ได้คำตอบว่าสำเร็จ และตัดสต็อกครั้งเดียว", async () => {
    const sku = await createSku(5)
    const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "CONFIRMED" })
    const body = { ...(await versionOf(id)), to: "READY" }
    const first = await post(id, body, staff)
    const before = await snapshot(id)

    const again = await post(id, body, staff)
    expect([again.status, again.body]).toEqual([200, first.body])
    expect(await snapshot(id)).toEqual(before)
    expect(await stockOf(sku.id)).toBe(3)
  })

  it("ส่งซ้ำหลังคนอื่นย้อนกลับแล้ว บอกสถานะตอนนี้ และไม่ตัดสต็อกอีก", async () => {
    const sku = await createSku(5)
    const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "IN_PRODUCTION" })
    const body = { ...(await versionOf(id)), to: "READY" }
    await post(id, body, staff)
    await ok(id, "IN_PRODUCTION", { reason: "แต่งใหม่" })

    const again = await post(id, body, staff)
    expect(again).toMatchObject({ status: 200, body: { data: { status: "IN_PRODUCTION" } } })
    expect(await stockOf(sku.id)).toBe(5)
  })

  it("คนเดียวกันแต่เหตุผลหรือสิ่งที่ทำกับสต็อกต่างจากเดิม ไม่ถือว่าเป็นคำขอเดิม", async () => {
    const sku = await createSku(5)
    const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "CONFIRMED" })
    await ok(id, "READY")
    const body = { ...(await versionOf(id)), to: "CANCELLED", reason: "เค้กล้ม", stock: "DAMAGED" }
    expect((await post(id, body)).status).toBe(200)

    expect((await post(id, body)).status).toBe(200)
    expect((await post(id, { ...body, reason: "ลูกค้าไม่มา" })).status).toBe(409)
    expect((await post(id, { ...body, stock: "RETURN" })).status).toBe(409)
    expect((await post(id, body, staff)).status).toBe(409)
    expect(await stockOf(sku.id)).toBe(3)
  })
})

it("เวอร์ชันของออเดอร์นำหน้านาฬิกาเครื่องนี้ ส่งยกเลิกซ้ำด้วยตัวเลือกสต็อกอีกแบบยังได้ 409", async () => {
  const sku = await createSku(5)
  const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "CONFIRMED" })
  await ok(id, "READY")
  // เครื่องที่นาฬิกาเร็วกว่าเป็นคนแก้ออเดอร์ครั้งล่าสุด
  const ahead = new Date(Date.now() + 60_000)
  await prisma.order.update({ where: { id }, data: { updatedAt: ahead } })
  const body = { ...(await versionOf(id)), to: "CANCELLED", reason: "เค้กล้ม", stock: "DAMAGED" }
  expect((await post(id, body)).status).toBe(200)

  expect((await post(id, { ...body, stock: "RETURN" })).status).toBe(409)
  expect((await post(id, body)).status).toBe(200)
  // ประวัติเรียงตามเวลา การคืนจึงต้องมาก่อนของเสียเสมอ
  expect(await movementsOf(id)).toEqual([
    ["SALE", -2],
    ["RETURN", 2],
    ["DAMAGED", -2],
  ])
  await expectHistoryMatches(sku.id, 5)
})

it("รายการสต็อกใช้เวลาเดียวกับเวอร์ชันของออเดอร์", async () => {
  const sku = await createSku(5)
  const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "CONFIRMED" })
  const timeOf = async (reason: "SALE" | "RETURN") =>
    (await prisma.stockMovement.findFirstOrThrow({ where: { orderId: id, reason } })).createdAt
  const versionTime = async () =>
    (await prisma.order.findUniqueOrThrow({ where: { id } })).updatedAt

  await ok(id, "READY")
  expect(await timeOf("SALE")).toEqual(await versionTime())
  await ok(id, "IN_PRODUCTION", { reason: "ก" })
  expect(await timeOf("RETURN")).toEqual(await versionTime())
})

it("เลือกของเสียแต่ SKU ถูกลบก่อนส่ง จึงไม่มีของให้ย้าย ส่งซ้ำยังได้คำตอบว่าสำเร็จ", async () => {
  const sku = await createSku(5)
  const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "CONFIRMED" })
  // รอบก่อนหน้ามีรายการคืนอยู่แล้ว ต้องไม่ถูกนับว่าเป็นของการยกเลิก
  await ok(id, "READY")
  await ok(id, "IN_PRODUCTION", { reason: "แต่งใหม่" })
  await ok(id, "READY")
  const body = { ...(await versionOf(id)), to: "CANCELLED", reason: "เค้กล้ม", stock: "DAMAGED" }
  await deleteSku(sku.id)
  expect((await post(id, body)).status).toBe(200)
  const before = await snapshot(id)

  expect((await post(id, body)).status).toBe(200)
  expect((await post(id, body, staff)).status).toBe(409)
  expect(await snapshot(id)).toEqual(before)
})

describe("คำขอพร้อมกัน", { timeout: ROUNDS_TIMEOUT }, () => {
  const statusesOf = (answers: { status: number }[]) => answers.map(({ status }) => status).sort()

  it("สองคนกดพร้อมส่งพร้อมกัน ตัดครั้งเดียว อีกคนได้ 409", async () => {
    const sku = await createSku(9)
    const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "CONFIRMED" })
    const body = { ...(await versionOf(id)), to: "READY" }
    const answers = await raceOn(id, [
      () => post(id, body, staff),
      () => post(id, body, otherStaff),
    ])
    expect(statusesOf(answers)).toEqual([200, 409])
    expect(await stockOf(sku.id)).toBe(7)
    expect(await movementsOf(id)).toEqual([["SALE", -2]])
  })

  it("คนเดียวกันส่งคำขอเดิมพร้อมกัน ตัดครั้งเดียว ได้คำตอบเดียวกัน", async () => {
    const sku = await createSku(9)
    const { id } = await seedOrder([{ sku, quantity: 2 }], { status: "CONFIRMED" })
    const body = { ...(await versionOf(id)), to: "READY" }
    const send = () => post(id, body, staff)
    const answers = await raceOn(id, [send, send, send])
    expect(statusesOf(answers)).toEqual([200, 200, 200])
    expect(await stockOf(sku.id)).toBe(7)
    expect(await activitiesOf(id)).toHaveLength(1)
  })

  it("สองออเดอร์แย่งของชุดสุดท้าย SKU สลับลำดับกัน สำเร็จออเดอร์เดียวและไม่รอกันเป็นวง", async () => {
    const [a, b] = [await createSku(2, "A"), await createSku(2, "B")]
    const orders = [
      await seedOrder(
        [
          { sku: a, quantity: 2 },
          { sku: b, quantity: 2 },
        ],
        { status: "CONFIRMED" },
      ),
      await seedOrder(
        [
          { sku: b, quantity: 2 },
          { sku: a, quantity: 2 },
        ],
        { status: "CONFIRMED" },
      ),
    ]
    const answers = await Promise.all(orders.map(({ id }) => change(id, "READY")))
    expect(statusesOf(answers)).toEqual([200, 409])
    expect([await stockOf(a.id), await stockOf(b.id)]).toEqual([0, 0])
    await expectHistoryMatches(a.id, 2)
  })

  it("สร้างออเดอร์หลาย SKU พร้อมกับตัดและคืนสต็อก SKU ชุดเดียวกัน สำเร็จทั้งหมด", async () => {
    const skus = await createSkus(["A", "B", "C", "D"], 100)
    const lines = skus.map((sku) => ({ sku, quantity: 1 }))
    const createBody = (order: typeof skus) => ({
      requestId: randomUUID(),
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: "2099-01-15T09:00:00Z",
      items: order.map(({ id }) => ({ type: "SKU", skuId: id, unitPrice: "350", quantity: 1 })),
    })
    for (let round = 0; round < 4; round++) {
      const cut = await seedOrder(lines, { status: "CONFIRMED" })
      const undone = await seedOrder([...lines].reverse(), { status: "CONFIRMED" })
      await ok(undone.id, "READY")
      const answers = await Promise.all([
        staff.agent.post(PATH).send(createBody(skus)),
        change(cut.id, "READY"),
        staff.agent.post(PATH).send(createBody([...skus].reverse())),
        change(undone.id, "CANCELLED", { reason: "ก", stock: "DAMAGED" }),
      ])
      expect(answers.map(({ status }) => status)).toEqual([201, 200, 201, 200])
    }
    for (const { id } of skus) {
      expect(await stockOf(id)).toBe(92)
      await expectHistoryMatches(id, 100)
    }
  })

  it("สร้างออเดอร์ที่ถือล็อก SKU แรกแล้ว กับการตัดสต็อกที่รออยู่ ไม่รอกันเป็นวง", async () => {
    const skus = await createSkus(["A", "B"], 5)
    const ordered = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM product_sku ORDER BY product_id, id
    `
    const { id } = await seedOrder(
      skus.map((sku) => ({ sku, quantity: 1 })),
      { status: "CONFIRMED" },
    )
    let sent: Promise<Answer>
    await prisma.$transaction(async (tx) => {
      const lock = (skuId: string) =>
        tx.$queryRaw`SELECT id FROM product_sku WHERE id = ${skuId}::uuid FOR KEY SHARE`
      await lock(ordered[0].id)
      sent = change(id, "READY")
      await waitUntilBlocked()
      // ถ้าการตัดสต็อกถือ SKU ที่สองไว้ก่อน บรรทัดนี้จะรอกันเป็นวง
      await lock(ordered[1].id)
    })
    expect((await sent!).status).toBe(200)
  })

  it("ปรับสต็อกมือและลบสินค้าสวนกับการตัด ประวัติยังตรงกับสต็อก", async () => {
    const [a, b] = [await createSku(10, "A"), await createSku(10, "B")]
    const { id } = await seedOrder(
      [
        { sku: a, quantity: 2 },
        { sku: b, quantity: 2 },
      ],
      { status: "CONFIRMED" },
    )
    const adjust = (skuId: string) =>
      manager.agent
        .post("/api/v1/inventory/adjustments")
        .send({ skuId, type: "DAMAGED", quantity: 3 })
    const [ready, adjusted, deleted] = await Promise.all([
      change(id, "READY"),
      adjust(a.id),
      manager.agent.delete(`/api/v1/products/${b.productId}`),
    ])
    expect([ready.status, adjusted.status, deleted.status]).toEqual([200, 201, 204])
    expect(await stockOf(a.id)).toBe(5)
    const isSkipped = (await activitiesOf(id)).some(([type]) => type === "STOCK_SKIPPED")
    expect(await stockOf(b.id)).toBe(isSkipped ? 10 : 8)
    await expectHistoryMatches(a.id, 10)
    await expectHistoryMatches(b.id, 10)
  })

  it("รับเงิน คืนเงิน เพิ่มบันทึก และลบลูกค้า สวนกับการยกเลิก ไม่รอกันเป็นวง", async () => {
    const customer = await prisma.customer.create({ data: { name: "สมใจ", phone: "0812345678" } })
    const { id } = await seedOrder([], { customerId: customer.id, receivedAmount: "600" })
    const body = { ...(await versionOf(id)), to: "CANCELLED", reason: "ก" }
    const money = (path: string, amount: string) =>
      manager.agent
        .post(`/api/v1/payments${path}`)
        .send({ requestId: randomUUID(), orderId: id, method: "CASH", amount, reason: "ก" })
        .then((res) => res as Answer)
    const answers = await raceOn(id, [
      () => post(id, body),
      () => money("", "100"),
      () => money("/refunds", "50"),
      () =>
        staff.agent
          .post(`${PATH}/${id}/notes`)
          .send({ requestId: randomUUID(), note: "ก", customerId: customer.id })
          .then((res) => res as Answer),
    ])
    const [cancelled, received, refunded, noted] = answers.map(({ status }) => status)
    expect([cancelled, refunded, noted]).toEqual([200, 201, 201])
    expect([201, 409]).toContain(received)

    const [again, erased] = await Promise.all([
      post(id, body),
      manager.agent.delete(`/api/v1/customers/${customer.id}`).send({ shownOrderIds: [id] }),
    ])
    expect([again.status, erased.status]).toEqual([200, 204])
  })
})
