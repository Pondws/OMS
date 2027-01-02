import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import type { Prisma } from "../generated/prisma/client"
import {
  createSku,
  DEADLOCK_MESSAGE,
  imagePath,
  login,
  prisma,
  resetShop,
  ROUNDS_TIMEOUT,
  waitUntilBlocked,
} from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Sku = Awaited<ReturnType<typeof createSku>>
type Body = Record<string, unknown>
type Answer = {
  status: number
  body: {
    data: Body & { items: Body[] }
    message: string
    errors?: { field: string; message: string }[]
  }
}

const ORDERS = "/api/v1/orders"
const SETS = "/api/v1/product-sets"
const DUE = "2099-01-15T09:00:00.000Z"
const CODES = ["CAKE", "TEA", "COFFEE", "COCOA", "BUTTER", "NUT", "CHOC"] as const
type Code = (typeof CODES)[number]
type Picks = Partial<Record<Code, number>>

let staff: Session
let manager: Session
let skus: Record<Code, Sku>

beforeAll(async () => {
  staff = await login("STAFF")
  manager = await login("MANAGER")
})
beforeEach(async () => {
  await resetShop()
  skus = {} as Record<Code, Sku>
  for (const code of CODES) skus[code] = await createSku(20, code)
})

const option = (code: Code, overrides: Body = {}) => ({
  skuId: skus[code].id,
  extraPrice: "0",
  defaultQuantity: 0,
  ...overrides,
})
/** เซ็ตตัวอย่างในแผน ฿590 */
const setBody = (overrides: Body = {}) => ({
  name: "เซ็ตปีใหม่",
  description: null,
  imagePath: null,
  price: "590.00",
  status: "ACTIVE",
  groups: [
    { name: null, pickCount: 1, maxPerOption: null, options: [option("CAKE")] },
    {
      name: "เครื่องดื่ม",
      pickCount: 1,
      maxPerOption: null,
      options: [
        option("TEA", { defaultQuantity: 1 }),
        option("COFFEE"),
        option("COCOA", { extraPrice: "15" }),
      ],
    },
    {
      name: "คุกกี้",
      pickCount: 6,
      maxPerOption: null,
      options: [option("BUTTER"), option("NUT", { extraPrice: "10" }), option("CHOC")],
    },
  ],
  ...overrides,
})

type SetData = {
  id: string
  updatedAt: string
  groups: { id: string; name: string | null; options: { skuId: string }[] }[]
}
const createSet = async (overrides: Body = {}): Promise<SetData> => {
  const res = await manager.agent.post(SETS).send(setBody(overrides))
  expect(res.status, JSON.stringify(res.body)).toBe(201)
  return res.body.data
}
const readSet = async (id: string): Promise<SetData> =>
  (await manager.agent.get(`${SETS}/${id}`).expect(200)).body.data
const changeSet = async (set: SetData, overrides: Body = {}): Promise<SetData> => {
  const { updatedAt } = await readSet(set.id)
  const res = await manager.agent
    .put(`${SETS}/${set.id}`)
    .send({ ...setBody(overrides), updatedAt })
  expect(res.status, JSON.stringify(res.body)).toBe(200)
  return res.body.data
}

const EXAMPLE: Picks = { COCOA: 1, BUTTER: 4, NUT: 2 }

const choicesOf = (set: SetData, picks: Picks) =>
  set.groups
    .filter(({ options }) => options.length > 1)
    .map(({ id, options }) => ({
      groupId: id,
      options: options.flatMap(({ skuId }) => {
        const code = CODES.find((key) => skus[key].id === skuId)!
        return picks[code] ? [{ skuId, quantity: picks[code] }] : []
      }),
    }))
const setItem = (set: SetData, picks: Picks = EXAMPLE, overrides: Body = {}) => ({
  type: "SET",
  setId: set.id,
  setUpdatedAt: set.updatedAt,
  quantity: 1,
  choices: choicesOf(set, picks),
  ...overrides,
})
const skuItem = (code: Code, quantity = 1) => ({
  type: "SKU",
  skuId: skus[code].id,
  unitPrice: "350",
  quantity,
})
const orderBody = (items: Body[], overrides: Body = {}) => ({
  requestId: randomUUID(),
  channel: "STORE",
  fulfillment: "PICKUP",
  dueAt: DUE,
  items,
  ...overrides,
})

const post = async (items: Body[], overrides: Body = {}) =>
  (await staff.agent.post(ORDERS).send(orderBody(items, overrides))) as Answer
const create = async (items: Body[], overrides: Body = {}) => {
  const res = await post(items, overrides)
  expect(res.status, JSON.stringify(res.body)).toBe(201)
  return res.body.data.id as string
}
const detail = async (id: string) =>
  (await staff.agent.get(`${ORDERS}/${id}`).expect(200)).body.data
const refusedCreate = async (items: Body[], status: number) => {
  const res = await post(items)
  expect(res.status, JSON.stringify(res.body)).toBe(status)
  expect(await prisma.order.count()).toBe(0)
  return res.body
}

const savedItem = ({ id, type, quantity }: Body, overrides: Body = {}) => ({
  type: `SAVED_${type as string}`,
  id,
  quantity,
  ...overrides,
})
/** เนื้อหาที่ฟอร์มส่งเมื่อเปิดแล้วไม่ได้แก้อะไร */
const formBody = async (id: string) => {
  const order = await detail(id)
  return {
    updatedAt: order.updatedAt,
    channel: order.channel,
    fulfillment: order.fulfillment,
    dueAt: order.dueAt,
    discount: order.money.discount,
    discountReason: order.money.discountReason,
    instructions: order.instructions,
    items: order.items.map((item: Body) => savedItem(item)) as Body[],
  }
}
const edit = async (
  id: string,
  change: (items: Body[]) => Body[],
  overrides: Body = {},
  { agent }: Session = staff,
) => {
  const body = await formBody(id)
  const items = change(body.items)
  return (await agent.put(`${ORDERS}/${id}`).send({ ...body, items, ...overrides })) as Answer
}
const editOk = async (...args: Parameters<typeof edit>) => {
  const res = await edit(...args)
  expect(res.status, JSON.stringify(res.body)).toBe(200)
}
const snapshot = (id: string) =>
  prisma.order.findUniqueOrThrow({
    where: { id },
    include: {
      items: {
        orderBy: { sortOrder: "asc" },
        include: { components: { orderBy: { sortOrder: "asc" } } },
      },
      activities: { orderBy: { createdAt: "asc" } },
    },
  })
const refusedEdit = async (id: string, change: (items: Body[]) => Body[], status: number) => {
  const before = await snapshot(id)
  const res = await edit(id, change)
  expect(res.status, JSON.stringify(res.body)).toBe(status)
  expect(await snapshot(id)).toEqual(before)
  return res.body
}
const lastNote = async (orderId: string) =>
  (
    await prisma.orderActivity.findFirstOrThrow({
      where: { orderId, type: "EDITED" },
      orderBy: { createdAt: "desc" },
    })
  ).note
const reservedOf = async (...codes: Code[]) => {
  const { data } = (await manager.agent.get("/api/v1/inventory").expect(200)).body as {
    data: { id: string; reserved: number }[]
  }
  return codes.map((code) => data.find(({ id }) => id === skus[code].id)?.reserved)
}
const setSku = (code: Code, data: Prisma.ProductSkuUpdateInput) =>
  prisma.productSku.update({ where: { id: skus[code].id }, data })

describe("ขายเซ็ต", () => {
  it("คิดราคาตามตัวอย่างในแผน เติมของตายตัวให้ และเก็บของที่เลือกเป็นจำนวนต่อ 1 เซ็ต", async () => {
    await setSku("NUT", { price: "42.50" })
    const set = await createSet()
    const id = await create([setItem(set, EXAMPLE, { quantity: 2 })])

    const order = await snapshot(id)
    expect(order.itemsTotal.toFixed(2)).toBe("1250.00")
    const [item] = order.items
    expect(item).toMatchObject({
      type: "SET",
      setId: set.id,
      skuId: null,
      name: "เซ็ตปีใหม่",
      quantity: 2,
    })
    expect(item.unitPrice.toFixed(2)).toBe("625.00")
    expect(
      item.components.map((part) => [
        part.groupName,
        part.name,
        part.skuCode,
        part.quantity,
        part.extraPrice.toFixed(2),
        part.listPrice.toFixed(2),
      ]),
    ).toEqual([
      [null, "CAKE", "CAKE", 1, "0.00", "350.00"],
      ["เครื่องดื่ม", "COCOA", "COCOA", 1, "15.00", "350.00"],
      ["คุกกี้", "BUTTER", "BUTTER", 4, "0.00", "350.00"],
      ["คุกกี้", "NUT", "NUT", 2, "10.00", "42.50"],
    ])
    expect(await reservedOf("CAKE", "TEA", "COCOA", "BUTTER", "NUT", "CHOC")).toEqual([
      2, 0, 2, 8, 4, 0,
    ])
  })

  it("ส่วนลด มัดจำ และเงินที่รับพร้อมออเดอร์คิดจากราคาที่บวกแล้ว", async () => {
    const set = await createSet()
    const items = [setItem(set, EXAMPLE, { quantity: 2 }), skuItem("BUTTER")]
    const payment = { method: "CASH", amount: "750" }
    const id = await create(items, { discount: "100", discountReason: "ลูกค้าประจำ", payment })
    expect((await detail(id)).money).toMatchObject({
      itemsTotal: "1600.00",
      total: "1500.00",
      depositRequired: "750.00",
      netReceived: "750.00",
      outstanding: "750.00",
    })
  })

  it("เซ็ตที่มีแต่ของตายตัวไม่ต้องส่งของที่เลือก", async () => {
    const groups = [{ name: null, pickCount: 6, maxPerOption: null, options: [option("BUTTER")] }]
    const set = await createSet({ groups })
    const id = await create([setItem(set, {}, { quantity: 3, choices: [] })])
    expect(await reservedOf("BUTTER")).toEqual([18])
    expect((await detail(id)).items[0]).toMatchObject({ unitPrice: "590.00", lineTotal: "1770.00" })
  })

  it("เซ็ตเดียวกันที่เลือกต่างกันเป็นคนละรายการ และตัดสต็อกรวมกับสินค้าเดี่ยว", async () => {
    const set = await createSet()
    const id = await create([
      setItem(set, { TEA: 1, BUTTER: 6 }, { quantity: 2 }),
      setItem(set, { COFFEE: 1, BUTTER: 1, CHOC: 5 }),
      skuItem("BUTTER", 2),
    ])
    await prisma.order.update({ where: { id }, data: { status: "CONFIRMED" } })
    const { status: from, updatedAt } = await detail(id)
    await manager.agent
      .post(`${ORDERS}/${id}/status`)
      .send({ from, updatedAt, to: "READY" })
      .expect(200)
    const rows = await prisma.stockMovement.findMany({
      where: { orderId: id },
      orderBy: { sku: { sku: "asc" } },
      select: { delta: true, sku: { select: { sku: true } } },
    })
    expect(rows.map(({ sku, delta }) => [sku.sku, delta])).toEqual([
      ["BUTTER", -15],
      ["CAKE", -3],
      ["CHOC", -5],
      ["COFFEE", -1],
      ["TEA", -2],
    ])
  })

  it("ของไม่พอยังรับออเดอร์ได้", async () => {
    const set = await createSet()
    await create([setItem(set, { TEA: 1, CHOC: 6 }, { quantity: 100 })])
    expect(await reservedOf("CHOC")).toEqual([600])
  })

  it("ครัวไม่มีสิทธิ์ออเดอร์ จึงค้นและขายเซ็ตไม่ได้", async () => {
    const set = await createSet()
    const kitchen = await login("KITCHEN")
    await kitchen.agent
      .post(ORDERS)
      .send(orderBody([setItem(set)]))
      .expect(403)
    await kitchen.agent.get(`${ORDERS}/sellable-sets`).expect(403)
    expect(await prisma.order.count()).toBe(0)
  })

  it("ไม่รับราคาที่หน้าเว็บส่งมาเอง ไม่ว่าของเซ็ตหรือของที่เลือก", async () => {
    const set = await createSet()
    const [first, ...rest] = choicesOf(set, EXAMPLE)
    for (const extra of [
      { unitPrice: "1" },
      { price: "1" },
      { id: randomUUID() },
      {
        choices: [
          { ...first, options: first.options.map((pick) => ({ ...pick, extraPrice: "0" })) },
          ...rest,
        ],
      },
    ]) {
      await refusedCreate([setItem(set, EXAMPLE, extra)], 400)
    }
  })

  const wrongChoices: [string, (set: SetData) => unknown[]][] = [
    ["เลือกขาด", (set) => choicesOf(set, { TEA: 1, BUTTER: 5 })],
    ["เลือกเกิน", (set) => choicesOf(set, { TEA: 1, BUTTER: 4, NUT: 3 })],
    ["กลุ่มหาย", (set) => choicesOf(set, EXAMPLE).slice(1)],
    ["ไม่ส่งกลุ่มเลย", () => []],
    [
      "กลุ่มซ้ำ",
      (set) => {
        const [drink, cookie] = choicesOf(set, EXAMPLE)
        return [drink, drink, cookie]
      },
    ],
    [
      "กลุ่มของเซ็ตอื่น",
      (set) => [
        ...choicesOf(set, EXAMPLE),
        { ...choicesOf(set, EXAMPLE)[0], groupId: randomUUID() },
      ],
    ],
    [
      "SKU นอกกลุ่ม",
      (set) => {
        const [drink, cookie] = choicesOf(set, EXAMPLE)
        return [{ ...drink, options: [{ skuId: skus.BUTTER.id, quantity: 1 }] }, cookie]
      },
    ],
    [
      "SKU ซ้ำในกลุ่ม",
      (set) => {
        const [drink, cookie] = choicesOf(set, EXAMPLE)
        const butter = { skuId: skus.BUTTER.id, quantity: 3 }
        return [drink, { ...cookie, options: [butter, butter] }]
      },
    ],
    [
      "เลือกของตายตัวมาเอง",
      (set) => [
        ...choicesOf(set, EXAMPLE),
        { groupId: set.groups[0].id, options: [{ skuId: skus.CAKE.id, quantity: 1 }] },
      ],
    ],
    [
      "จำนวนติดลบหักล้างกัน",
      (set) => {
        const [drink, cookie] = choicesOf(set, EXAMPLE)
        const options = [
          { skuId: skus.BUTTER.id, quantity: 7 },
          { skuId: skus.NUT.id, quantity: -1 },
        ]
        return [drink, { ...cookie, options }]
      },
    ],
  ]
  it.each(wrongChoices)("%s ตอบ 400", async (_label, choices) => {
    const set = await createSet()
    const { errors } = await refusedCreate([setItem(set, {}, { choices: choices(set) })], 400)
    expect(errors?.[0].field).toMatch(/^items\.0\.choices/)
  })

  it("เลือกแบบเดิมเกินที่ซ้ำได้ตอบ 400 ไม่เกินสร้างได้", async () => {
    const groups = setBody().groups.map((group) =>
      group.name === "คุกกี้" ? { ...group, maxPerOption: 3 } : group,
    )
    const set = await createSet({ groups })
    const { errors } = await refusedCreate([setItem(set, EXAMPLE)], 400)
    expect(errors?.[0].field).toBe("items.0.choices")
    await create([setItem(set, { TEA: 1, BUTTER: 3, NUT: 3 })])
  })

  it("เซ็ตถูกแก้หลังจากที่เห็น ตอบ 409 พร้อมเซ็ตล่าสุด ก่อนตรวจของที่เลือก", async () => {
    const set = await createSet()
    const latest = await changeSet(set, { price: "650.00" })
    // กลุ่มถูกสร้างใหม่ทั้งหมด ของที่เลือกไว้จึงอ้างกลุ่มที่ไม่มีแล้ว
    const { data } = await refusedCreate([skuItem("TEA"), setItem(set)], 409)
    expect(data.items).toEqual([
      {
        index: 1,
        setId: set.id,
        reason: "SET_CHANGED",
        currentSet: expect.objectContaining({
          id: set.id,
          price: "650.00",
          updatedAt: latest.updatedAt,
        }),
      },
    ])
    const { currentSet } = data.items[0]
    const sellable = await staff.agent.get(`${ORDERS}/sellable-sets`).expect(200)
    expect(sellable.body.data).toEqual([currentSet])
    const id = await create([setItem(currentSet as SetData)])
    expect((await detail(id)).items[0].unitPrice).toBe("685.00")
  })

  it.each<[string, (set: SetData) => Promise<unknown>]>([
    [
      "ปิดขาย",
      (set) =>
        manager.agent.patch(`${SETS}/${set.id}/status`).send({ status: "INACTIVE" }).expect(200),
    ],
    ["ลบ", (set) => manager.agent.delete(`${SETS}/${set.id}`).expect(204)],
    [
      "แก้แล้วของตายตัวปิดขาย",
      async (set) => {
        await changeSet(set)
        await setSku("CAKE", { status: "INACTIVE" })
      },
    ],
  ])("เซ็ตถูก%s ตอบ 409 โดยไม่มีเซ็ตให้ใช้แทน", async (_label, change) => {
    const set = await createSet()
    await change(set)
    const { data } = await refusedCreate([setItem(set)], 409)
    expect(data.items).toEqual([
      { index: 0, setId: set.id, reason: "SET_CHANGED", currentSet: null },
    ])
  })

  it("เซ็ตที่ไม่มีอยู่ตอบ 409 และเวอร์ชันล่าสุดของเซ็ตที่ปิดขายก็ขายไม่ได้", async () => {
    const set = await createSet({ status: "INACTIVE" })
    for (const item of [setItem(set), setItem({ ...set, id: randomUUID() })]) {
      const { data } = await refusedCreate([item], 409)
      expect(data.items).toMatchObject([{ reason: "SET_CHANGED", currentSet: null }])
    }
  })

  it("SKU ที่เลือกหรือของตายตัวปิดขายหรือลบตอบ 409 ส่วนตัวที่ไม่ได้เลือกไม่มีผล", async () => {
    const set = await createSet()
    await setSku("CHOC", { status: "INACTIVE" })
    await setSku("TEA", { deletedAt: new Date() })
    await create([setItem(set)])
    await prisma.order.deleteMany()

    await setSku("NUT", { status: "INACTIVE" })
    await prisma.product.update({
      where: { id: skus.CAKE.productId },
      data: { status: "INACTIVE" },
    })
    const changedPrice = { ...skuItem("BUTTER"), unitPrice: "1" }
    const { data } = await refusedCreate([setItem(set), changedPrice], 409)
    expect(data.items).toEqual([
      {
        index: 0,
        setId: set.id,
        reason: "OPTION_UNAVAILABLE",
        skuIds: [skus.CAKE.id, skus.NUT.id],
      },
      { index: 1, skuId: skus.BUTTER.id, reason: "PRICE_CHANGED", currentPrice: "350.00" },
    ])
  })

  it("ส่งซ้ำด้วย requestId เดิมหลังเซ็ตถูกแก้ ปิดขาย หรือลบ ได้ออเดอร์เดิม", async () => {
    const set = await createSet()
    const requestId = randomUUID()
    const id = await create([setItem(set)], { requestId })
    const before = await snapshot(id)
    await changeSet(set, { price: "999.00" })
    await manager.agent.delete(`${SETS}/${set.id}`).expect(204)

    const again = await post([setItem(set)], { requestId })
    expect([again.status, again.body.data.id]).toEqual([200, id])
    expect(await snapshot(id)).toEqual(before)
    expect(await prisma.order.count()).toBe(1)
  })

  it("SKU ไม่ซ้ำกันได้ 50 นับเฉพาะที่เลือก เกินแล้วตอบ 400", async () => {
    const extra: Sku[] = []
    for (let index = 0; index < 48; index++) extra.push(await createSku(1, `E-${index}`))
    const lines = extra.map(({ id }) => ({ type: "SKU", skuId: id, unitPrice: "350", quantity: 1 }))
    const groups = [
      { name: "คุกกี้", pickCount: 3, maxPerOption: 2, options: setBody().groups[2].options },
    ]
    const set = await createSet({ groups })

    const { errors } = await refusedCreate(
      [...lines, setItem(set, { BUTTER: 1, NUT: 1, CHOC: 1 })],
      400,
    )
    expect(errors?.[0].field).toBe("items")
    const id = await create([...lines, setItem(set, { BUTTER: 2, NUT: 1 })])
    await editOk(id, (items) => items)
    await refusedEdit(id, (items) => [...items, skuItem("CHOC")], 400)
  })
})

describe("GET /orders/sellable-sets", () => {
  const search = async (query: Body = {}) =>
    (await staff.agent.get(`${ORDERS}/sellable-sets`).query(query).expect(200)).body.data

  it("มีราคา เวอร์ชัน และตัวเลือก ตัวที่ปิดขายบอกไว้ ตัวที่ลบแล้วไม่ส่งแต่กลุ่มยังต้องเลือก", async () => {
    const set = await createSet()
    await create([setItem(set, { TEA: 1, BUTTER: 6 }, { quantity: 2 })])
    await setSku("COFFEE", { deletedAt: new Date() })
    await setSku("COCOA", { deletedAt: new Date() })
    await setSku("NUT", { status: "INACTIVE" })

    const [found] = await search()
    expect(found).toMatchObject({
      id: set.id,
      name: "เซ็ตปีใหม่",
      coverUrl: null,
      price: "590.00",
      updatedAt: set.updatedAt,
      available: 4,
      groups: [
        { name: null, pickCount: 1, isFixed: true },
        { name: "เครื่องดื่ม", pickCount: 1, isFixed: false },
        { name: "คุกกี้", pickCount: 6, maxPerOption: null, isFixed: false },
      ],
    })
    expect(found.groups[1].options).toEqual([
      {
        skuId: skus.TEA.id,
        productName: "TEA",
        variantLabel: null,
        coverUrl: null,
        extraPrice: "0.00",
        defaultQuantity: 1,
        stock: 20,
        reserved: 2,
        isSellable: true,
      },
    ])
    expect(
      found.groups[2].options.map(({ isSellable, reserved }: Body) => [isSellable, reserved]),
    ).toEqual([
      [true, 12],
      [false, 0],
      [true, 0],
    ])
  })

  it("ไม่แสดงเซ็ตที่ปิดขาย ลบแล้ว หรือเลือกไม่ครบ และจำกัดจำนวนหลังตัดเซ็ตเหล่านั้นออก", async () => {
    await createSet({ name: "ก ปิด", status: "INACTIVE" })
    const deleted = await createSet({ name: "ก ลบ" })
    await manager.agent.delete(`${SETS}/${deleted.id}`).expect(204)
    const fixed = (code: Code) => [
      { name: null, pickCount: 2, maxPerOption: null, options: [option(code)] },
    ]
    await createSet({ name: "ก ของปิด", groups: fixed("CAKE") })
    await createSet({ name: "ข เซ็ตชา", groups: fixed("TEA") })
    await createSet({ name: "ค เซ็ตกาแฟ", groups: fixed("COFFEE") })
    await setSku("CAKE", { status: "INACTIVE" })

    const namesOf = async (query?: Body) => (await search(query)).map(({ name }: Body) => name)
    expect(await namesOf()).toEqual(["ข เซ็ตชา", "ค เซ็ตกาแฟ"])
    expect(await namesOf({ limit: 1 })).toEqual(["ข เซ็ตชา"])
    expect(await namesOf({ search: "กาแฟ" })).toEqual(["ค เซ็ตกาแฟ"])
  })
})

describe("แก้ออเดอร์ที่มีเซ็ต", () => {
  const saveBefore = async (picks: Picks = EXAMPLE, quantity = 2) => {
    const set = await createSet()
    const id = await create([setItem(set, picks, { quantity }), skuItem("BUTTER")])
    return { set, id }
  }

  it("ไม่ได้แก้เซ็ต แก้แค่ส่วนอื่น เซ็ตกับของที่เลือกไม่เปลี่ยนแม้เซ็ตถูกลบแล้ว", async () => {
    const { set, id } = await saveBefore()
    await changeSet(set, { name: "ชื่อใหม่", price: "999.00" })
    await manager.agent.delete(`${SETS}/${set.id}`).expect(204)
    await setSku("NUT", { deletedAt: new Date() })
    const before = await snapshot(id)

    await editOk(id, (items) => items)
    expect(await snapshot(id)).toEqual(before)

    await editOk(id, (items) => items, { instructions: "ผูกโบว์แดง" })
    const after = await snapshot(id)
    expect(after.items).toEqual(before.items)
    expect(after.total).toEqual(before.total)
    expect(await lastNote(id)).toBe("แก้คำขอพิเศษ\nยอดรวม: ฿1600.00 เท่าเดิม")
  })

  it("ลดและลบได้แม้เซ็ตหรือของข้างในไม่ขายแล้ว แต่เพิ่มไม่ได้", async () => {
    const { set, id } = await saveBefore()
    const raise = (items: Body[]) => [{ ...items[0], quantity: 3 }, items[1]]
    const refusalOf = async () => (await refusedEdit(id, raise, 409)).data.items

    await setSku("NUT", { status: "INACTIVE" })
    expect(await refusalOf()).toEqual([
      { index: 0, setId: set.id, reason: "OPTION_UNAVAILABLE", skuIds: [skus.NUT.id] },
    ])
    await manager.agent.delete(`${SETS}/${set.id}`).expect(204)
    expect(await refusalOf()).toEqual([
      { index: 0, setId: set.id, reason: "SET_CHANGED", currentSet: null },
    ])

    await editOk(id, (items) => [{ ...items[0], quantity: 1 }, items[1]])
    expect(await lastNote(id)).toBe(
      "เซ็ตปีใหม่ (รายการที่ 1): จำนวน 2 เป็น 1\nยอดรวม: ฿1600.00 เป็น ฿975.00",
    )
    expect(await reservedOf("CAKE", "BUTTER")).toEqual([1, 5])

    await editOk(id, (items) => items.slice(1))
    expect(await lastNote(id)).toContain("ลบเซ็ตปีใหม่ (รายการที่ 1) ฿625.00 × 1")
    expect(await reservedOf("CAKE", "BUTTER")).toEqual([0, 1])
    expect(await prisma.orderItemComponent.count()).toBe(0)
  })

  it("เพิ่มจำนวนใช้ของและราคาเดิม แม้เซ็ตเปลี่ยนราคา ราคาที่บวก และกลุ่มไปแล้ว", async () => {
    const { set, id } = await saveBefore()
    const before = await snapshot(id)
    await changeSet(set, {
      price: "700.00",
      groups: [
        {
          name: "ของหวาน",
          pickCount: 2,
          maxPerOption: null,
          options: [option("CHOC", { extraPrice: "99" }), option("TEA")],
        },
      ],
    })
    await editOk(id, (items) => [{ ...items[0], quantity: 3 }, items[1]])
    const after = await snapshot(id)
    expect(after.items[0]).toEqual({ ...before.items[0], quantity: 3 })
    expect(after.total.toFixed(2)).toBe("2225.00")
  })

  it("เซ็ตเดิมกับเซ็ตล่าสุดอยู่ในออเดอร์เดียวกันได้ คนละราคา", async () => {
    const { set, id } = await saveBefore()
    const latest = await changeSet(set, { price: "700.00" })
    await refusedEdit(id, (items) => [...items, setItem(set)], 409)
    await editOk(id, (items) => [...items, setItem(latest, { TEA: 1, CHOC: 6 })])

    const { items, money } = await detail(id)
    expect(items.map(({ type, unitPrice }: Body) => [type, unitPrice])).toEqual([
      ["SET", "625.00"],
      ["SKU", "350.00"],
      ["SET", "700.00"],
    ])
    expect(money.itemsTotal).toBe("2300.00")
    expect(items[2].components).toHaveLength(3)
    expect(await lastNote(id)).toContain("เพิ่มเซ็ตปีใหม่ ฿700.00 × 1")
    expect(await reservedOf("CAKE", "CHOC")).toEqual([3, 6])
  })

  it("สลับลำดับแล้วของที่เลือกยังอยู่กับเซ็ตเดิม", async () => {
    const { set, id } = await saveBefore()
    await editOk(id, (items) => [...items, setItem(set, { COFFEE: 1, CHOC: 6 })])
    const before = await snapshot(id)
    await editOk(id, (items) => items.toReversed())
    const after = await snapshot(id)
    const partsOf = ({ items }: typeof before) =>
      Object.fromEntries(items.map((item) => [item.id, item.components]))
    expect(after.items.map((item) => item.id)).toEqual(before.items.map((i) => i.id).reverse())
    expect(partsOf(after)).toEqual(partsOf(before))
  })

  it("รายการของออเดอร์อื่น ผิดประเภท หรือส่งของที่เลือกมากับรายการเดิม ตอบ 400", async () => {
    const { set, id } = await saveBefore()
    const other = await create([setItem(set)])
    const otherItem = (await detail(other)).items[0]
    await refusedEdit(id, () => [savedItem(otherItem)], 400)
    await refusedEdit(id, ([first]) => [{ ...first, type: "SAVED_SKU" }], 400)
    await refusedEdit(id, ([, second]) => [{ ...second, type: "SAVED_SET" }], 400)
    await refusedEdit(id, ([first]) => [{ ...first, choices: [] }], 400)
    await refusedEdit(id, ([first]) => [first, first], 400)
  })

  it("ส่งคำขอแก้เดิมซ้ำหลังเซ็ตถูกแก้ ไม่ได้ผลสองครั้ง", async () => {
    const { set, id } = await saveBefore()
    const body = await formBody(id)
    const sent = { ...body, items: [...body.items, setItem(set)] }
    await staff.agent.put(`${ORDERS}/${id}`).send(sent).expect(200)
    await changeSet(set, { price: "999.00" })
    const before = await snapshot(id)
    await staff.agent.put(`${ORDERS}/${id}`).send(sent).expect(200)
    expect(await snapshot(id)).toEqual(before)
  })

  it("บอก SKU และที่เหลือของแต่ละชิ้นโดยไม่นับยอดจองของออเดอร์นี้ เฉพาะตอนที่ยังแก้ได้", async () => {
    const { set, id } = await saveBefore()
    await create([setItem(set, { TEA: 1, BUTTER: 6 })])
    const partsOf = async () =>
      (await detail(id)).items[0].components.map(({ skuId, available }: Body) => [skuId, available])
    expect(await partsOf()).toEqual([
      [skus.CAKE.id, 19],
      [skus.COCOA.id, 20],
      [skus.BUTTER.id, 14],
      [skus.NUT.id, 20],
    ])
    await prisma.order.update({ where: { id }, data: { status: "COMPLETED" } })
    expect((await partsOf()).map(([, available]: unknown[]) => available)).toEqual(
      Array(4).fill(null),
    )
  })
})

describe("เปลี่ยนของในเซ็ตที่บันทึกแล้ว", () => {
  const LESS_BUTTER: Picks = { COCOA: 1, BUTTER: 3, NUT: 2, CHOC: 1 }

  const saveBefore = async (quantity = 2) => {
    const set = await createSet()
    const id = await create([setItem(set, EXAMPLE, { quantity }), skuItem("BUTTER")])
    return { set, id }
  }
  const swap =
    (set: SetData, picks: Picks, overrides: Body = {}) =>
    ([first, ...rest]: Body[]) => [
      setItem(set, picks, { id: first.id, quantity: first.quantity, ...overrides }),
      ...rest,
    ]
  const partsOf = ({ items }: Awaited<ReturnType<typeof snapshot>>) =>
    items[0].components.map(({ skuCode, quantity }) => [skuCode, quantity])
  const move = async (id: string, to: string, extra: Body = {}) => {
    const { status: from, updatedAt } = await detail(id)
    const res = await manager.agent
      .post(`${ORDERS}/${id}/status`)
      .send({ from, updatedAt, to, ...extra })
    expect(res.status, JSON.stringify(res.body)).toBe(200)
  }
  const stocksOf = async (...codes: Code[]) =>
    Promise.all(
      codes.map(
        async (code) =>
          (await prisma.productSku.findUniqueOrThrow({ where: { id: skus[code].id } })).stock,
      ),
    )

  it("เปลี่ยนรสที่ราคาเท่าเดิม บันทึกจริง มีประวัติ และยอดจองย้ายไปตัวใหม่", async () => {
    const { set, id } = await saveBefore()
    const before = await snapshot(id)
    expect(await reservedOf("BUTTER", "CHOC", "NUT")).toEqual([9, 0, 4])

    await editOk(id, swap(set, LESS_BUTTER))
    const after = await snapshot(id)
    expect(after.items.map((item) => item.id)).toEqual(before.items.map((item) => item.id))
    expect(after.items[0].unitPrice).toEqual(before.items[0].unitPrice)
    expect(after.items[1]).toEqual(before.items[1])
    expect(partsOf(after)).toEqual([
      ["CAKE", 1],
      ["COCOA", 1],
      ["BUTTER", 3],
      ["NUT", 2],
      ["CHOC", 1],
    ])
    expect(after.updatedAt.getTime()).toBeGreaterThan(before.updatedAt.getTime())
    expect(await lastNote(id)).toBe(
      "เซ็ตปีใหม่ (รายการที่ 1): ลดBUTTER 4 เป็น 3, เพิ่มCHOC 1\nยอดรวม: ฿1600.00 เท่าเดิม",
    )
    expect(await reservedOf("BUTTER", "CHOC", "NUT")).toEqual([7, 2, 4])
  })

  it("คิดราคาใหม่ทั้งรายการจากเซ็ตล่าสุด และคัดลอกชื่อกับราคาแยกชิ้นตอนนี้", async () => {
    const { set, id } = await saveBefore()
    const groups = setBody().groups.map((group) =>
      group.name === "คุกกี้"
        ? { ...group, options: [option("BUTTER"), option("NUT", { extraPrice: "12.50" })] }
        : group,
    )
    const latest = await changeSet(set, { name: "เซ็ตตรุษจีน", price: "650.00", groups })
    await setSku("NUT", { price: "42.00" })

    await editOk(id, swap(latest, { TEA: 1, BUTTER: 3, NUT: 3 }))
    const { items, total } = await snapshot(id)
    expect(items[0]).toMatchObject({ name: "เซ็ตตรุษจีน", setId: set.id, quantity: 2 })
    expect(items[0].unitPrice.toFixed(2)).toBe("687.50")
    expect(
      items[0].components.map(({ skuCode, extraPrice, listPrice }) => [
        skuCode,
        extraPrice.toFixed(2),
        listPrice.toFixed(2),
      ]),
    ).toEqual([
      ["CAKE", "0.00", "350.00"],
      ["TEA", "0.00", "350.00"],
      ["BUTTER", "0.00", "350.00"],
      ["NUT", "12.50", "42.00"],
    ])
    expect(total.toFixed(2)).toBe("1725.00")
    expect(await lastNote(id)).toBe(
      "เซ็ตปีใหม่ (รายการที่ 1): ราคา ฿625.00 เป็น ฿687.50, ชื่อเป็น เซ็ตตรุษจีน, " +
        "ลบCOCOA 1, ลดBUTTER 4 เป็น 3, เพิ่มNUT 2 เป็น 3, เพิ่มTEA 1\n" +
        "ยอดรวม: ฿1600.00 เป็น ฿1725.00",
    )
  })

  it("ส่งของเหมือนเดิมมา ใช้ของและราคาเดิม แม้เซ็ตล่าสุดราคาเปลี่ยน แก้ได้แค่จำนวน", async () => {
    const { set, id } = await saveBefore()
    const latest = await changeSet(set, {
      price: "999.00",
      groups: setBody().groups.map((group) =>
        group.name === "คุกกี้" ? { ...group, name: "คุกกี้เลือกรส" } : group,
      ),
    })
    const before = await snapshot(id)
    await editOk(id, swap(latest, EXAMPLE))
    expect(await snapshot(id)).toEqual(before)

    await editOk(id, swap(latest, EXAMPLE, { quantity: 3 }))
    const after = await snapshot(id)
    expect(after.items[0]).toEqual({ ...before.items[0], quantity: 3 })
    expect(after.total.toFixed(2)).toBe("2225.00")
  })

  it("เปลี่ยนของพร้อมจำนวนได้ และเปลี่ยนเฉพาะรายการนั้น แม้มีเซ็ตเดียวกันอีกรายการ", async () => {
    const { set, id } = await saveBefore()
    await editOk(id, (items) => [...items, setItem(set, EXAMPLE)])
    const before = await snapshot(id)
    await editOk(id, swap(set, LESS_BUTTER, { quantity: 5 }))
    const after = await snapshot(id)
    expect(after.items[0].quantity).toBe(5)
    expect(after.items.slice(1)).toEqual(before.items.slice(1))
    expect(await prisma.orderItemComponent.count()).toBe(9)
    expect(await reservedOf("CAKE", "BUTTER", "CHOC")).toEqual([6, 20, 5])
  })

  it("id ของออเดอร์อื่น คนละเซ็ต คนละประเภท ซ้ำกัน หรือส่งราคามาเอง ตอบ 400", async () => {
    const { set, id } = await saveBefore()
    const otherSet = await createSet({ name: "เซ็ตอื่น" })
    const other = await create([setItem(set)])
    const [otherItem] = (await detail(other)).items
    const changes: ((items: Body[]) => Body[])[] = [
      swap(set, LESS_BUTTER, { id: otherItem.id }),
      swap(set, LESS_BUTTER, { id: randomUUID() }),
      swap(otherSet, LESS_BUTTER),
      ([, second]) => [setItem(set, LESS_BUTTER, { id: second.id })],
      (items) => [...swap(set, LESS_BUTTER)(items), items[0]],
      swap(set, LESS_BUTTER, { unitPrice: "1" }),
      swap(set, { TEA: 1, BUTTER: 5 }),
    ]
    for (const change of changes) await refusedEdit(id, change, 400)
  })

  it("เซ็ตถูกแก้ ลบ หรือของที่เลือกปิดขายระหว่างเลือก ตอบ 409 และออเดอร์ไม่เปลี่ยน", async () => {
    const { set, id } = await saveBefore()
    await setSku("CHOC", { status: "INACTIVE" })
    const closed = await refusedEdit(id, swap(set, LESS_BUTTER), 409)
    expect(closed.data.items).toEqual([
      { index: 0, setId: set.id, reason: "OPTION_UNAVAILABLE", skuIds: [skus.CHOC.id] },
    ])
    await changeSet(set, { price: "650.00", groups: setBody().groups.slice(0, 2) })
    const changed = await refusedEdit(id, swap(set, LESS_BUTTER), 409)
    expect(changed.data.items).toMatchObject([
      { index: 0, reason: "SET_CHANGED", currentSet: { price: "650.00" } },
    ])
    await manager.agent.delete(`${SETS}/${set.id}`).expect(204)
    const deleted = await refusedEdit(id, swap(set, LESS_BUTTER), 409)
    expect(deleted.data.items).toMatchObject([{ reason: "SET_CHANGED", currentSet: null }])
  })

  it("SKU ไม่ซ้ำ 50 แบบนับหลังเปลี่ยน ของเดิมที่เอาออกไม่นับ", async () => {
    const lines: Body[] = []
    for (let index = 0; index < 46; index++) {
      const { id: skuId } = await createSku(1, `E-${index}`)
      lines.push({ type: "SKU", skuId, unitPrice: "350", quantity: 1 })
    }
    const set = await createSet()
    const id = await create([setItem(set), ...lines])
    const { errors } = await refusedEdit(id, swap(set, LESS_BUTTER), 400)
    expect(errors?.[0].field).toBe("items")
    await editOk(id, swap(set, { TEA: 1, CHOC: 4, NUT: 2 }))
  })

  it("ยอดเพิ่มแล้วบอกมัดจำที่ขาด ยอดลดแล้วบอกเงินที่ต้องคืน", async () => {
    const set = await createSet()
    const payment = { method: "CASH", amount: "312.50" }
    const id = await create([setItem(set)], { payment })
    await move(id, "CONFIRMED")
    await editOk(id, swap(set, { COCOA: 1, NUT: 6 }))
    expect((await detail(id)).money).toMatchObject({
      total: "665.00",
      depositRequired: "332.50",
      depositMissing: "20.00",
    })

    const paid = await create([setItem(set)], { payment: { method: "CASH", amount: "625" } })
    await editOk(paid, swap(set, { TEA: 1, BUTTER: 6 }))
    expect((await detail(paid)).money).toMatchObject({ total: "590.00", amountToReturn: "35.00" })
  })

  it("กำลังผลิตพนักงานเปลี่ยนไม่ได้ ผู้จัดการเปลี่ยนได้ และใบงานที่ครัวเปิดค้างกดต่อไม่ได้", async () => {
    const { set, id } = await saveBefore()
    await prisma.order.update({ where: { id }, data: { status: "IN_PRODUCTION" } })
    const kitchen = await login("KITCHEN")
    const ticketPath = `/api/v1/production/orders/${id}`
    const readTicket = async () => (await kitchen.agent.get(ticketPath).expect(200)).body.data
    const finish = ({ updatedAt }: Body) =>
      kitchen.agent
        .post(`${ticketPath}/status`)
        .send({ from: "IN_PRODUCTION", updatedAt, to: "READY" })
    const opened = await readTicket()

    await refusedEdit(id, swap(set, LESS_BUTTER), 403)
    const res = await edit(id, swap(set, LESS_BUTTER), {}, manager)
    expect(res.status, JSON.stringify(res.body)).toBe(200)

    await finish(opened).expect(409)
    expect(await stocksOf("BUTTER", "CHOC")).toEqual([20, 20])
    const latest = await readTicket()
    expect(latest.items[0].components).toContainEqual({
      name: "CHOC",
      variantLabel: null,
      quantity: 1,
    })
    await finish(latest).expect(200)
    expect(await stocksOf("BUTTER", "CHOC")).toEqual([13, 18])
  })

  it("พร้อมส่งต้องย้อนก่อน สต็อกเดิมคืนครบแล้วตัดใหม่ตามของใหม่", async () => {
    const { set, id } = await saveBefore()
    await prisma.order.update({ where: { id }, data: { status: "CONFIRMED" } })
    await move(id, "READY")
    expect(await stocksOf("BUTTER", "CHOC")).toEqual([11, 20])
    await refusedEdit(id, swap(set, LESS_BUTTER), 409)

    await move(id, "IN_PRODUCTION", { reason: "ลูกค้าเปลี่ยนรส" })
    expect(await stocksOf("BUTTER", "CHOC")).toEqual([20, 20])
    expect((await edit(id, swap(set, LESS_BUTTER), {}, manager)).status).toBe(200)
    await move(id, "READY")
    expect(await stocksOf("BUTTER", "CHOC")).toEqual([13, 18])
  })

  it("ส่งคำขอเดิมซ้ำหลังเซ็ตถูกแก้ ไม่ได้ผลสองครั้ง แต่เนื้อหาอื่นจากเวอร์ชันเก่าถูกปฏิเสธ", async () => {
    const { set, id } = await saveBefore()
    const body = await formBody(id)
    const send = (picks: Picks) =>
      staff.agent
        .put(`${ORDERS}/${id}`)
        .send({ ...body, items: swap(set, picks)(body.items) })
        .then(({ status }) => status)
    expect(await send(LESS_BUTTER)).toBe(200)
    await changeSet(set, { price: "999.00" })
    const before = await snapshot(id)
    expect(await send(LESS_BUTTER)).toBe(200)
    expect(await send({ TEA: 1, CHOC: 6 })).toBe(409)
    expect(await snapshot(id)).toEqual(before)
  })

  it("สองคนเปลี่ยนพร้อมกัน สำเร็จคนเดียว และของที่เลือกไม่ปนกัน", async () => {
    const { set, id } = await saveBefore()
    const body = await formBody(id)
    const wanted: Picks[] = [LESS_BUTTER, { TEA: 1, CHOC: 6 }]
    const statuses = await Promise.all(
      wanted.map((picks) =>
        staff.agent
          .put(`${ORDERS}/${id}`)
          .send({ ...body, items: swap(set, picks)(body.items) })
          .then(({ status }) => status),
      ),
    )
    expect([...statuses].sort()).toEqual([200, 409])
    const parts = partsOf(await snapshot(id))
    const expected = { CAKE: 1, ...wanted[statuses.indexOf(200)] }
    expect(parts).toHaveLength(Object.keys(expected).length)
    expect(Object.fromEntries(parts)).toEqual(expected)
  })
})

describe("GET /orders/sellable-sets/:id และ sale.canChange", () => {
  const read = (id: string) => staff.agent.get(`${ORDERS}/sellable-sets/${id}`)
  const canChange = async (id: string) =>
    (await detail(id)).items.map(({ sale }: { sale: Body | null }) => sale?.canChange)

  it("ได้เซ็ตล่าสุดแบบเดียวกับช่องค้นหา แม้ตัวที่เลือกไว้ปิดขายแต่กลุ่มยังเลือกครบ", async () => {
    const set = await createSet()
    const id = await create([setItem(set), skuItem("TEA")])
    await changeSet(set, { price: "650.00" })
    await setSku("NUT", { status: "INACTIVE" })
    const { data } = (await read(set.id).expect(200)).body
    const list = await staff.agent.get(`${ORDERS}/sellable-sets`).expect(200)
    expect(list.body.data).toEqual([data])
    expect(data.price).toBe("650.00")
    expect(await canChange(id)).toEqual([true, false])
  })

  it.each<[string, (set: SetData) => Promise<unknown>]>([
    [
      "ปิดขาย",
      (set) => prisma.productSet.update({ where: { id: set.id }, data: { status: "INACTIVE" } }),
    ],
    ["ลบแล้ว", (set) => manager.agent.delete(`${SETS}/${set.id}`).expect(204)],
    ["มีของตายตัวที่ปิดขาย", () => setSku("CAKE", { status: "INACTIVE" })],
  ])("เซ็ตที่%s ตอบ 404 และเปลี่ยนของไม่ได้", async (_label, close) => {
    const set = await createSet()
    const id = await create([setItem(set)])
    await close(set)
    await read(set.id).expect(404)
    expect(await canChange(id)).toEqual([false])
  })

  it("เซ็ตที่ไม่มีอยู่ตอบ 404 id ผิดรูปแบบตอบ 400 และครัวไม่มีสิทธิ์", async () => {
    await read(randomUUID()).expect(404)
    await read("abc").expect(400)
    const kitchen = await login("KITCHEN")
    await kitchen.agent.get(`${ORDERS}/sellable-sets/${randomUUID()}`).expect(403)
  })
})

describe("คำขอพร้อมกัน", { timeout: ROUNDS_TIMEOUT }, () => {
  it("เซ็ตถูกแก้ระหว่างที่ออเดอร์รออยู่ ได้ 409 ไม่ใช่ราคาเก่า", async () => {
    const set = await createSet()
    let sent: Promise<Answer> | undefined
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM product_set WHERE id = ${set.id}::uuid FOR UPDATE`
      sent = post([setItem(set)])
      await waitUntilBlocked()
      await tx.productSet.update({ where: { id: set.id }, data: { price: "700.00" } })
    })
    const res = await sent!
    expect(res.status).toBe(409)
    expect(res.body.data.items).toMatchObject([
      { reason: "SET_CHANGED", currentSet: { price: "700.00" } },
    ])
    expect(await prisma.order.count()).toBe(0)
  })

  it("แก้เซ็ตต้องรอออเดอร์ที่อ่านราคาไปแล้วบันทึกเสร็จ", async () => {
    const set = await createSet()
    const sku = skus.CAKE
    let sale: Promise<Answer> | undefined
    let change: Promise<unknown> | undefined
    await prisma.$transaction(async (tx) => {
      // หยุดออเดอร์ไว้หลังล็อกเซ็ตแล้ว
      await tx.$queryRaw`SELECT id FROM product_sku WHERE id = ${sku.id}::uuid FOR UPDATE`
      sale = post([setItem(set)])
      await waitUntilBlocked()
      change = manager.agent
        .patch(`${SETS}/${set.id}/status`)
        .send({ status: "INACTIVE" })
        .then((res) => res)
      await waitUntilBlocked(2)
      const [{ status }] = await tx.productSet.findMany({ select: { status: true } })
      expect(status).toBe("ACTIVE")
    })
    expect((await sale!).status).toBe(201)
    expect(await change!).toMatchObject({ status: 200 })
  })

  it("ล็อกลูกค้า ออเดอร์ เซ็ตเรียงตาม id แล้ว SKU คำขอที่รออยู่จึงไม่ถืออะไรที่คนอื่นต้องใช้ต่อ", async () => {
    const sets = [await createSet(), await createSet({ name: "เซ็ตสอง" })].sort((a, b) =>
      a.id < b.id ? -1 : 1,
    )
    const id = await create([skuItem("TEA")])
    const customer = await prisma.customer.create({ data: { name: "สมใจ", phone: "0812345678" } })
    const body = { ...(await formBody(id)), customerId: customer.id }
    const items = [setItem(sets[1]), setItem(sets[0]), skuItem("BUTTER")]
    const sendEdit = () =>
      staff.agent
        .put(`${ORDERS}/${id}`)
        .send({ ...body, items })
        .then((res) => res as Answer)

    let sent: Promise<Answer> | undefined
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM customer WHERE id = ${customer.id}::uuid FOR UPDATE`
      sent = sendEdit()
      await waitUntilBlocked()
      await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${id}::uuid FOR UPDATE NOWAIT`
      await tx.$queryRaw`SELECT id FROM product_set FOR UPDATE NOWAIT`
      await tx.$queryRaw`SELECT id FROM product_sku FOR UPDATE NOWAIT`
    })
    expect((await sent!).status).toBe(200)

    const create2 = () => post(items)
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM product_set WHERE id = ${sets[0].id}::uuid FOR UPDATE`
      sent = create2()
      await waitUntilBlocked()
      await tx.$queryRaw`SELECT id FROM product_set WHERE id = ${sets[1].id}::uuid FOR UPDATE NOWAIT`
      await tx.$queryRaw`SELECT id FROM product_sku FOR UPDATE NOWAIT`
    })
    expect((await sent!).status).toBe(201)
  })

  it("สร้าง แก้ออเดอร์ แก้เซ็ต แก้สินค้า และตัดสต็อกที่ใช้ SKU ร่วมกัน ไม่รอกันเป็นวง", async () => {
    await prisma.productSku.updateMany({ data: { stock: 1000 } })
    const other = {
      name: "เซ็ตสลับ",
      groups: setBody()
        .groups.toReversed()
        .map((group) => ({ ...group, options: group.options.toReversed() })),
    }
    const first = await createSet()
    const second = await createSet(other)
    const productBodyOf = async (code: Code) => {
      const { productId } = skus[code]
      const { data } = (await manager.agent.get(`/api/v1/products/${productId}`).expect(200)).body
      return {
        path: `/api/v1/products/${productId}`,
        body: {
          name: data.name,
          slug: data.slug,
          categoryId: data.category.id,
          status: "ACTIVE",
          updatedAt: data.updatedAt,
          skus: [{ sku: code, price: "350.00", status: "ACTIVE" }],
          images: [{ path: imagePath(), sortOrder: 0 }],
        },
      }
    }

    for (let round = 0; round < 6; round++) {
      const [a, b] = [await readSet(first.id), await readSet(second.id)]
      const edited = await create([setItem(a), skuItem("TEA")])
      const cut = await create([skuItem("NUT"), setItem(b), setItem(a, { COFFEE: 1, CHOC: 6 })])
      await prisma.order.update({ where: { id: cut }, data: { status: "CONFIRMED" } })
      const { updatedAt } = await detail(cut)
      const form = await formBody(edited)
      const product = await productBodyOf("BUTTER")

      const answers = (await Promise.all([
        post([setItem(a), setItem(b), skuItem("BUTTER")]),
        post([skuItem("CHOC"), setItem(b), setItem(a)]),
        staff.agent
          .put(`${ORDERS}/${edited}`)
          .send({ ...form, items: [{ ...form.items[0], quantity: 2 }, setItem(b)] }),
        manager.agent
          .put(`${SETS}/${first.id}`)
          .send({ ...setBody({ price: `60${round}.00` }), updatedAt: a.updatedAt }),
        manager.agent
          .put(`${SETS}/${second.id}`)
          .send({ ...setBody({ ...other, price: `61${round}.00` }), updatedAt: b.updatedAt }),
        manager.agent.put(product.path).send(product.body),
        manager.agent
          .post(`${ORDERS}/${cut}/status`)
          .send({ from: "CONFIRMED", updatedAt, to: "READY" }),
      ])) as Answer[]

      for (const { status, body } of answers) {
        expect(body.message).not.toBe(DEADLOCK_MESSAGE)
        expect([200, 201, 409], JSON.stringify(body)).toContain(status)
      }
      expect(answers.slice(3).map(({ status }) => status)).toEqual([200, 200, 200, 200])
    }
  })
})
