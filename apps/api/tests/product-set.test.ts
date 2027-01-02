import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { createSku, login, prisma, resetShop, setImagePath, waitUntilBlocked } from "./helpers/db"

const PATH = "/api/v1/product-sets"
const STALE_MESSAGE = "มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่"

type Agent = Awaited<ReturnType<typeof login>>["agent"]
let agent: Agent
let others: { role: "MANAGER" | "STAFF" | "KITCHEN"; agent: Agent }[]

beforeAll(async () => {
  ;({ agent } = await login())
  others = []
  for (const role of ["MANAGER", "STAFF", "KITCHEN"] as const) {
    others.push({ role, agent: (await login(role)).agent })
  }
})
beforeEach(resetShop)

const option = (skuId: string, overrides: Record<string, unknown> = {}) => ({
  skuId,
  extraPrice: "0",
  defaultQuantity: 0,
  ...overrides,
})

const group = (options: ReturnType<typeof option>[], overrides: Record<string, unknown> = {}) => ({
  name: options.length > 1 ? "คุกกี้" : null,
  pickCount: 2,
  maxPerOption: null,
  options,
  ...overrides,
})

const setBody = (groups: unknown[], overrides: Record<string, unknown> = {}) => ({
  name: "เซ็ตปีใหม่",
  description: null,
  imagePath: null,
  price: "590.00",
  status: "ACTIVE",
  groups,
  ...overrides,
})

const createSkus = async (stocks: number[], price = "350.00") => {
  const ids: string[] = []
  for (const stock of stocks) {
    const { id } = await createSku(stock, `SKU-${randomUUID()}`)
    await prisma.productSku.update({ where: { id }, data: { price } })
    ids.push(id)
  }
  return ids
}

const create = async (groups: unknown[], overrides?: Record<string, unknown>) => {
  const res = await agent.post(PATH).send(setBody(groups, overrides))
  expect(res.body.errors ?? res.body.message).toBeUndefined()
  expect(res.status).toBe(201)
  return res.body.data
}

const read = async (id: string) => (await agent.get(`${PATH}/${id}`).expect(200)).body.data

const setSku = (id: string, data: { status?: "ACTIVE" | "INACTIVE"; deletedAt?: Date | null }) =>
  prisma.productSku.update({ where: { id }, data })

const reserve = (skuId: string, quantity: number) =>
  prisma.order.create({
    data: {
      requestId: randomUUID(),
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: new Date("2027-01-15T09:00:00Z"),
      itemsTotal: "1.00",
      total: "1.00",
      createdById: randomUUID(),
      items: { create: { type: "SKU", skuId, name: "คุกกี้", unitPrice: "1.00", quantity } },
    },
  })

describe("สร้างและอ่าน", () => {
  it("ครบทั้ง 3 แบบ และคงลำดับที่ส่งมา", async () => {
    const [cake] = await createSkus([5])
    const [tea, coffee, cocoa] = await createSkus([9, 9, 9], "60.00")
    const [butter, nut] = await createSkus([20, 20], "40.00")
    const imagePath = setImagePath()

    const created = await create(
      [
        group([option(cake)], { pickCount: 1 }),
        group(
          [
            option(tea, { defaultQuantity: 1 }),
            option(coffee),
            option(cocoa, { extraPrice: "15" }),
          ],
          { name: "เครื่องดื่ม", pickCount: 1 },
        ),
        group([option(butter), option(nut, { extraPrice: "10.00" })], {
          pickCount: 6,
          maxPerOption: 4,
        }),
      ],
      { imagePath, description: "ของขวัญ\nปีใหม่" },
    )

    expect(created).toMatchObject({
      name: "เซ็ตปีใหม่",
      description: "ของขวัญ\nปีใหม่",
      image: { path: imagePath, url: expect.stringContaining(imagePath) },
      price: "590.00",
      status: "ACTIVE",
      isSellable: true,
      blockers: [],
      groups: [
        { name: null, pickCount: 1, maxPerOption: null, options: [{ skuId: cake }] },
        {
          name: "เครื่องดื่ม",
          pickCount: 1,
          options: [
            { skuId: tea, defaultQuantity: 1, extraPrice: "0.00" },
            { skuId: coffee, defaultQuantity: 0 },
            { skuId: cocoa, extraPrice: "15.00" },
          ],
        },
        {
          name: "คุกกี้",
          pickCount: 6,
          maxPerOption: 4,
          options: [{ skuId: butter }, { skuId: nut }],
        },
      ],
    })
    expect(created.groups[0].options[0]).toEqual({
      skuId: cake,
      sku: expect.stringMatching(/^SKU-/),
      productName: expect.stringMatching(/^SKU-/),
      variantLabel: null,
      coverUrl: null,
      price: "350.00",
      stock: 5,
      reserved: 0,
      extraPrice: "0.00",
      defaultQuantity: 0,
      unavailableReason: null,
    })
    expect(created).not.toHaveProperty("deletedAt")
    expect(await read(created.id)).toEqual(created)
  })

  it("SKU เดียว 6 ชิ้นตั้งเป็นเซ็ตได้ และ SKU เดียวกันอยู่คนละกลุ่มได้", async () => {
    const [sku] = await createSkus([6])
    await create([group([option(sku)], { pickCount: 6 })], { name: "กล่อง 6 ชิ้น" })
    await create([group([option(sku)], { pickCount: 1 }), group([option(sku)], { pickCount: 1 })])
  })

  it("เท่ากับจำนวนสูงสุดบันทึกได้ คือ 10 กลุ่มและ 50 ตัวเลือก", async () => {
    const skus = await createSkus(Array(5).fill(1))
    const groups = Array.from({ length: 10 }, (_, index) =>
      group(
        skus.map((id) => option(id)),
        { name: `กลุ่ม ${index}` },
      ),
    )
    const created = await create(groups)
    expect(created.groups).toHaveLength(10)
  })

  it("รายการแบ่งหน้า ค้นหา กรองสถานะ และไม่มีเซ็ตที่ลบแล้ว", async () => {
    const [sku] = await createSkus([6])
    const names = ["ลด 10%", "ลด 100", "ปิดอยู่", "ลบแล้ว"]
    const sets = []
    for (const name of names) {
      const status = name === "ปิดอยู่" ? "INACTIVE" : "ACTIVE"
      sets.push(await create([group([option(sku)])], { name, status }))
    }
    await agent.delete(`${PATH}/${sets[3].id}`).expect(204)

    const list = async (query: object) => (await agent.get(PATH).query(query).expect(200)).body
    const namesOf = async (query: object) =>
      (await list(query)).data.map(({ name }: { name: string }) => name)

    const { data, meta } = await list({ limit: 2 })
    expect(meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 })
    expect(data[0]).toEqual(await read(data[0].id))
    expect(await namesOf({})).toEqual(["ปิดอยู่", "ลด 100", "ลด 10%"])
    expect(await namesOf({ limit: 2, page: 2 })).toEqual(["ลด 10%"])
    expect(await namesOf({ search: "10%" })).toEqual(["ลด 10%"])
    expect(await namesOf({ status: "INACTIVE" })).toEqual(["ปิดอยู่"])
    await agent.get(PATH).query({ status: "DELETED" }).expect(400)
  })

  it("ไม่พบเซ็ต หรือเซ็ตที่ลบแล้ว ตอบ 404 ทุก method", async () => {
    const [sku] = await createSkus([6])
    const { id, updatedAt } = await create([group([option(sku)])])
    await agent.delete(`${PATH}/${id}`).expect(204)

    for (const url of [`${PATH}/${id}`, `${PATH}/${randomUUID()}`]) {
      await agent.get(url).expect(404)
      await agent
        .put(url)
        .send({ ...setBody([group([option(sku)])]), updatedAt })
        .expect(404)
      await agent.patch(`${url}/status`).send({ status: "ACTIVE" }).expect(404)
      await agent.delete(url).expect(404)
    }
    await agent.get(`${PATH}/not-a-uuid`).expect(400)
  })
})

describe("กฎของกลุ่มและตัวเลือก", () => {
  let a: string
  let b: string
  let c: string
  beforeEach(async () => {
    ;[a, b, c] = await createSkus([9, 9, 9])
  })

  const cases: [string, () => unknown[], string][] = [
    ["ไม่มีกลุ่ม", () => [], "groups"],
    ["กลุ่มไม่มีตัวเลือก", () => [group([])], "groups.0.options"],
    ["รวมแค่ 1 ชิ้น", () => [group([option(a)], { pickCount: 1 })], "groups"],
    [
      "เกิน 10 กลุ่ม",
      () => Array.from({ length: 11 }, () => group([option(a)], { pickCount: 1 })),
      "groups",
    ],
    ["หลายตัวเลือกแต่ไม่มีชื่อ", () => [group([option(a), option(b)], { name: null })], "groups.0.name"],
    ["ชื่อกลุ่มว่าง", () => [group([option(a), option(b)], { name: " " })], "groups.0.name"],
    [
      "ชื่อกลุ่มซ้ำ",
      () => [
        group([option(a), option(b)], { name: "Cookie" }),
        group([option(a), option(b)], { name: "COOKIE" }),
      ],
      "groups.1.name",
    ],
    [
      "ของตายตัวบวกราคา",
      () => [group([option(a, { extraPrice: "0.01" })])],
      "groups.0.options.0.extraPrice",
    ],
    [
      "ราคาที่บวกติดลบ",
      () => [group([option(a, { extraPrice: "-1" }), option(b)])],
      "groups.0.options.0.extraPrice",
    ],
    ["เลือก 0 ชิ้น", () => [group([option(a)], { pickCount: 0 })], "groups.0.pickCount"],
    ["เลือก 100 ชิ้น", () => [group([option(a)], { pickCount: 100 })], "groups.0.pickCount"],
    ["เลือก 1.5 ชิ้น", () => [group([option(a)], { pickCount: 1.5 })], "groups.0.pickCount"],
    [
      "ซ้ำได้มากกว่าที่ต้องเลือก",
      () => [group([option(a), option(b)], { maxPerOption: 3 })],
      "groups.0.maxPerOption",
    ],
    [
      "ซ้ำได้ 0 ชิ้น",
      () => [group([option(a), option(b)], { maxPerOption: 0 })],
      "groups.0.maxPerOption",
    ],
    [
      "ไม่ซ้ำแต่ตัวเลือกไม่พอ",
      () => [group([option(a), option(b)], { pickCount: 3, maxPerOption: 1 })],
      "groups.0.maxPerOption",
    ],
    [
      "ของตายตัวที่จำกัดการซ้ำจนไม่ครบ",
      () => [group([option(a)], { maxPerOption: 1 })],
      "groups.0.maxPerOption",
    ],
    [
      "ตัวเริ่มต้นรวมไม่ครบ",
      () => [group([option(a, { defaultQuantity: 1 }), option(b)])],
      "groups.0.options",
    ],
    [
      "ตัวเริ่มต้นรวมเกิน",
      () => [group([option(a, { defaultQuantity: 2 }), option(b, { defaultQuantity: 1 })])],
      "groups.0.options",
    ],
    [
      "ตัวเริ่มต้นเกินที่ซ้ำได้",
      () => [group([option(a, { defaultQuantity: 2 }), option(b), option(c)], { maxPerOption: 1 })],
      "groups.0.options.0.defaultQuantity",
    ],
    [
      "ตัวเริ่มต้นติดลบ",
      () => [group([option(a, { defaultQuantity: -1 }), option(b, { defaultQuantity: 3 })])],
      "groups.0.options.0.defaultQuantity",
    ],
    [
      "SKU ซ้ำในกลุ่ม แม้ต่างตัวพิมพ์",
      () => [group([option(a), option(a.toUpperCase())])],
      "groups.0.options.1.skuId",
    ],
    ["SKU ที่ไม่มีจริง", () => [group([option(randomUUID())])], "groups.0.options.0.skuId"],
  ]

  it.each(cases)("%s ตอบ 400 และไม่บันทึก", async (_name, groups, field) => {
    const res = await agent.post(PATH).send(setBody(groups()))

    expect(res.status).toBe(400)
    expect(res.body.errors.map((e: { field: string }) => e.field)).toContain(field)
    expect(await prisma.productSet.count()).toBe(0)
  })

  it("ตัวเลือกรวมเกิน 50 แถวไม่ได้", async () => {
    const ids = Array.from({ length: 51 }, () => randomUUID())
    const groups = [ids.slice(0, 26), ids.slice(26)].map((part, index) =>
      group(
        part.map((id) => option(id)),
        { name: `กลุ่ม ${index}` },
      ),
    )
    const res = await agent.post(PATH).send(setBody(groups))
    expect(res.status).toBe(400)
    expect(res.body.errors).toEqual([{ field: "groups", message: "ตัวเลือกรวมกันได้ไม่เกิน 50 แถว" }])
  })

  it.each([
    ["name", " "],
    ["name", "ก".repeat(201)],
    ["price", "0"],
    ["price", 590],
    ["price", "10000000000"],
    ["imagePath", "products/6f0c1a52-6f0e-4c55-9d5e-111111111111.webp"],
    ["status", "DELETED"],
    ["available", 1],
  ])("%s เป็น %j ตอบ 400", async (field, value) => {
    await agent
      .post(PATH)
      .send(setBody([group([option(a)])], { [field]: value }))
      .expect(400)
  })

  it("ตัวเริ่มต้นครบพอดีบันทึกได้ และเลือก 6 ไม่ซ้ำจาก 6 ได้", async () => {
    await create(
      [
        group([option(a, { defaultQuantity: 1 }), option(b, { defaultQuantity: 1 })], {
          maxPerOption: 1,
        }),
      ],
      { name: "ก" },
    )
    const six = [a, b, c, ...(await createSkus([1, 1, 1]))]
    await create(
      [
        group(
          six.map((id) => option(id)),
          { pickCount: 6, maxPerOption: 1 },
        ),
      ],
      { name: "ข" },
    )
  })

  it("เพิ่ม SKU ที่ปิดขายหรือลบแล้วไม่ได้ ทั้งที่ตัว SKU และที่สินค้า", async () => {
    const productOf = async (id: string) =>
      (await prisma.productSku.findUniqueOrThrow({ where: { id } })).productId
    const [d] = await createSkus([9])
    await setSku(a, { status: "INACTIVE" })
    await setSku(b, { deletedAt: new Date() })
    await prisma.product.update({ where: { id: await productOf(c) }, data: { status: "INACTIVE" } })
    await prisma.product.update({
      where: { id: await productOf(d) },
      data: { deletedAt: new Date() },
    })

    for (const id of [a, b, c, d]) {
      const res = await agent.post(PATH).send(setBody([group([option(id)])]))
      expect(res.status).toBe(400)
      expect(res.body.errors[0].field).toBe("groups.0.options.0.skuId")
    }
  })
})

describe("แก้ไข", () => {
  const put = (id: string, body: object) => agent.put(`${PATH}/${id}`).send(body)

  it("แทนที่ทั้งเซ็ต และเก็บ id กับวันที่สร้าง", async () => {
    const [a, b] = await createSkus([9, 9])
    const before = await create([group([option(a)])], { imagePath: setImagePath() })

    const res = await put(before.id, {
      ...setBody([group([option(b), option(a)], { name: "ใหม่" })], {
        name: "ชื่อใหม่",
        price: "99.50",
      }),
      updatedAt: before.updatedAt,
    })

    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({
      id: before.id,
      createdAt: before.createdAt,
      name: "ชื่อใหม่",
      price: "99.50",
      image: null,
      groups: [{ name: "ใหม่", options: [{ skuId: b }, { skuId: a }] }],
    })
    expect(Date.parse(res.body.data.updatedAt)).toBeGreaterThan(Date.parse(before.updatedAt))
    expect(await prisma.productSetGroup.count()).toBe(1)
    expect(await read(before.id)).toEqual(res.body.data)
  })

  it("updatedAt เก่าตอบ 409 STALE และไม่เปลี่ยนอะไร แม้ชื่อซ้ำด้วย", async () => {
    const [a] = await createSkus([9])
    await create([group([option(a)])], { name: "อีกเซ็ต" })
    const { id, updatedAt } = await create([group([option(a)])])
    await agent.patch(`${PATH}/${id}/status`).send({ status: "INACTIVE" }).expect(200)
    const before = await read(id)

    const res = await put(id, { ...setBody([group([option(a)])], { name: "อีกเซ็ต" }), updatedAt })

    expect(res.status).toBe(409)
    expect(res.body).toEqual({ message: STALE_MESSAGE, code: "STALE" })
    expect(await read(id)).toEqual(before)
  })

  it("ต้องส่ง updatedAt และ status", async () => {
    const [a] = await createSkus([9])
    const { id, updatedAt } = await create([group([option(a)])])
    await put(id, setBody([group([option(a)])])).expect(400)
    await put(id, { ...setBody([group([option(a)])], { status: undefined }), updatedAt }).expect(
      400,
    )
  })

  it("แก้พร้อมกัน สำเร็จคนเดียว", async () => {
    const [a] = await createSkus([9])
    const { id, updatedAt } = await create([group([option(a)])])
    const results = await Promise.all(
      ["ก", "ข", "ค"].map((name) =>
        put(id, { ...setBody([group([option(a)])], { name }), updatedAt }),
      ),
    )
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409, 409])
    expect(await prisma.productSetGroup.count()).toBe(1)
  })

  it("รอคนที่ล็อกเซ็ตอยู่แล้วเห็นค่าใหม่", async () => {
    const [a] = await createSkus([9])
    const { id, updatedAt } = await create([group([option(a)])])
    let pending: Promise<{ status: number }> | undefined
    await prisma.$transaction(async (tx) => {
      await tx.productSet.update({
        where: { id },
        data: { updatedAt: new Date(Date.now() + 1000) },
      })
      pending = put(id, { ...setBody([group([option(a)])]), updatedAt }).then((res) => res)
      await waitUntilBlocked()
    })
    expect((await pending)?.status).toBe(409)
  })

  it("SKU เดิมที่ปิดขายเก็บไว้ได้ แต่เพิ่มตัวที่ปิดขายไม่ได้ และตัวที่ลบแล้วต้องเอาออก", async () => {
    const [kept, closed, deleted] = await createSkus([9, 9, 9])
    const { id, updatedAt } = await create([group([option(kept), option(deleted)])])
    await setSku(kept, { status: "INACTIVE" })
    await setSku(closed, { status: "INACTIVE" })
    await setSku(deleted, { deletedAt: new Date() })
    const [live] = await createSkus([9])
    const save = (ids: string[]) =>
      put(id, { ...setBody([group(ids.map((skuId) => option(skuId)))]), updatedAt })

    const withDeleted = await save([kept, deleted])
    expect(withDeleted.status).toBe(400)
    expect(withDeleted.body.errors[0].field).toBe("groups.0.options.1.skuId")
    expect((await save([kept, closed])).status).toBe(400)
    expect((await save([kept, live])).status).toBe(200)
  })
})

describe("ชื่อซ้ำ", () => {
  it("ตอบ 409 ทั้งตอนสร้างและแก้ แต่บันทึกชื่อเดิมของตัวเองได้", async () => {
    const [a] = await createSkus([9])
    const groups = [group([option(a)])]
    await create(groups, { name: "Gift" })
    const { id, updatedAt } = await create(groups, { name: "อื่น" })

    const created = await agent.post(PATH).send(setBody(groups, { name: "gift" }))
    expect(created.status).toBe(409)
    expect(created.body).toEqual({ message: "ชื่อนี้ถูกใช้แล้ว" })
    await agent
      .put(`${PATH}/${id}`)
      .send({ ...setBody(groups, { name: "GIFT" }), updatedAt })
      .expect(409)
    await agent
      .put(`${PATH}/${id}`)
      .send({ ...setBody(groups, { name: "อื่น" }), updatedAt })
      .expect(200)
  })

  it("ส่งสร้างพร้อมกันได้เซ็ตเดียว", async () => {
    const [a] = await createSkus([9])
    const results = await Promise.all(
      Array.from({ length: 4 }, () => agent.post(PATH).send(setBody([group([option(a)])]))),
    )
    expect(results.map(({ status }) => status).sort()).toEqual([201, 409, 409, 409])
    expect(new Set(results.flatMap(({ body }) => body.message ?? []))).toEqual(
      new Set(["ชื่อนี้ถูกใช้แล้ว"]),
    )
    expect(await prisma.productSet.count()).toBe(1)
  })

  it("ลบแล้วแถวยังอยู่ และใช้ชื่อเดิมตั้งเซ็ตใหม่ได้", async () => {
    const [a] = await createSkus([9])
    const { id } = await create([group([option(a)])])
    await agent.delete(`${PATH}/${id}`).expect(204)
    await create([group([option(a)])])

    const deleted = await prisma.productSet.findUniqueOrThrow({ where: { id } })
    expect(deleted.deletedAt).not.toBeNull()
    expect(await prisma.productSet.count()).toBe(2)
  })
})

describe("ขายได้เมื่อไร", () => {
  it("ของตายตัวปิดขายแล้วเซ็ตขายไม่ได้พร้อมเหตุผล และขายได้เองเมื่อเปิดกลับ", async () => {
    const [a, b] = await createSkus([9, 9])
    const { id, updatedAt } = await create([group([option(a)]), group([option(b)])])
    await setSku(a, { status: "INACTIVE" })

    const closed = await read(id)
    expect(closed).toMatchObject({ isSellable: false, available: 0, status: "ACTIVE", updatedAt })
    expect(closed.blockers).toEqual([
      {
        groupId: closed.groups[0].id,
        groupName: null,
        options: [
          {
            skuId: a,
            productName: closed.groups[0].options[0].productName,
            variantLabel: null,
            reason: "INACTIVE",
          },
        ],
      },
    ])

    await setSku(a, { status: "ACTIVE" })
    expect(await read(id)).toMatchObject({ isSellable: true, blockers: [], available: 4 })
  })

  it("ซ้ำได้ไม่จำกัด: เหลือตัวเดียวยังขายได้ ปิดหมดขายไม่ได้", async () => {
    const [a, b] = await createSkus([9, 9])
    const { id } = await create([group([option(a), option(b)])])
    await setSku(a, { status: "INACTIVE" })

    const one = await read(id)
    expect(one).toMatchObject({ isSellable: true, blockers: [] })
    expect(
      one.groups[0].options.map((o: { unavailableReason: string }) => o.unavailableReason),
    ).toEqual(["INACTIVE", null])

    await setSku(b, { deletedAt: new Date() })
    const none = await read(id)
    expect(none.isSellable).toBe(false)
    expect(none.blockers[0].options.map((o: { reason: string }) => o.reason)).toEqual([
      "INACTIVE",
      "DELETED",
    ])
  })

  it("ไม่ซ้ำ: เหลือไม่พอให้เลือกครบขายไม่ได้ แม้ยังมีตัวที่ใช้ได้", async () => {
    const [a, b, c] = await createSkus([9, 9, 9])
    const { id } = await create([group([option(a), option(b), option(c)], { maxPerOption: 1 })])
    await setSku(a, { status: "INACTIVE" })
    expect((await read(id)).isSellable).toBe(true)
    await setSku(b, { status: "INACTIVE" })
    expect(await read(id)).toMatchObject({ isSellable: false, available: 0 })
  })

  it("ของหมดยังขายได้", async () => {
    const [a] = await createSkus([0])
    expect(await create([group([option(a)])])).toMatchObject({ isSellable: true, available: 0 })
  })

  it("เปิดขายได้เมื่อทุกกลุ่มขายได้ ทั้งทาง PATCH และ PUT ส่วนปิดได้เสมอ", async () => {
    const [a] = await createSkus([9])
    const { id } = await create([group([option(a)])])
    const patch = (status: string) => agent.patch(`${PATH}/${id}/status`).send({ status })
    await setSku(a, { status: "INACTIVE" })

    const closed = await patch("INACTIVE").expect(200)
    expect(closed.body.data).toMatchObject({ status: "INACTIVE", isSellable: false })

    const refused = await patch("ACTIVE")
    expect(refused.status).toBe(409)
    expect(refused.body.message).toContain("เปิดขายเซ็ตไม่ได้")
    const { updatedAt } = closed.body.data
    await agent
      .put(`${PATH}/${id}`)
      .send({ ...setBody([group([option(a)])]), updatedAt })
      .expect(409)
    expect((await read(id)).updatedAt).toBe(updatedAt)

    await setSku(a, { status: "ACTIVE" })
    const opened = await patch("ACTIVE").expect(200)
    expect(opened.body.data).toMatchObject({ status: "ACTIVE", isSellable: true })
  })

  it("เซ็ตที่เปิดขายอยู่แก้ไขได้แม้มีกลุ่มที่เลือกไม่ครบ", async () => {
    const [a] = await createSkus([9])
    const { id, updatedAt } = await create([group([option(a)])])
    await setSku(a, { status: "INACTIVE" })
    const res = await agent
      .put(`${PATH}/${id}`)
      .send({ ...setBody([group([option(a)])], { price: "600.00" }), updatedAt })
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ status: "ACTIVE", isSellable: false, price: "600.00" })
  })
})

describe("ขายได้ไม่เกินกี่เซ็ต", () => {
  it.each([
    ["ซ้ำได้ไม่จำกัด", [10, 3, 2], { pickCount: 6 }, 2],
    ["ไม่ซ้ำ", [10, 1, 1], { pickCount: 2, maxPerOption: 1 }, 2],
    ["ซ้ำได้ 2", [10, 3, 2], { pickCount: 3, maxPerOption: 2 }, 5],
    ["ไม่ซ้ำและของหมดหนึ่งตัว", [10, 0], { pickCount: 2, maxPerOption: 1 }, 0],
    ["ของตายตัว", [7], { pickCount: 2 }, 3],
  ])("%s %j ได้ตามแผน", async (_name, stocks, rule, expected) => {
    const skus = await createSkus(stocks)
    const { available } = await create([
      group(
        skus.map((id) => option(id)),
        rule,
      ),
    ])
    expect(available).toBe(expected)
  })

  it("ใช้กลุ่มที่ได้น้อยที่สุด หักยอดจอง และจองเกินสต็อกนับเป็น 0", async () => {
    const [cake, butter, nut] = await createSkus([5, 10, 4])
    const { id } = await create([
      group([option(cake)], { pickCount: 1 }),
      group([option(butter), option(nut)], { pickCount: 2 }),
    ])
    expect((await read(id)).available).toBe(5)

    await reserve(butter, 8)
    expect((await read(id)).available).toBe(3)

    // ถ้านับติดลบ -2 ไปหักของอีกตัวจะเหลือ 1 เซ็ต
    await reserve(butter, 4)
    const after = await read(id)
    expect(after.available).toBe(2)
    expect(after.groups[1].options[0]).toMatchObject({ stock: 10, reserved: 12 })
  })
})

describe("ประหยัดอย่างน้อยและราคาสูงสุด", () => {
  const priced = async (prices: string[]) => {
    const ids = []
    for (const price of prices) ids.push((await createSkus([9], price))[0])
    return ids
  }

  it("ซ้ำได้ไม่จำกัดใช้ตัวเดียวที่แย่ที่สุดทุกชิ้น", async () => {
    const [cake, a, b] = await priced(["350.00", "40.00", "55.50"])
    const set = await create(
      [
        group([option(cake)], { pickCount: 1 }),
        group([option(a), option(b, { extraPrice: "10.25" })], { pickCount: 6 }),
      ],
      { price: "500.00" },
    )
    // 350 + 40×6 − 500 และ 500 + 10.25×6
    expect(set).toMatchObject({ minSaving: "90.00", maxPrice: "561.50" })
  })

  it("จำกัดการซ้ำใช้ตัวที่แย่ที่สุดเท่าที่ซ้ำได้ แล้วต่อด้วยตัวถัดไป", async () => {
    const [a, b, c] = await priced(["40.00", "50.00", "60.00"])
    const set = await create(
      [
        group([option(a, { extraPrice: "5" }), option(b, { extraPrice: "20" }), option(c)], {
          pickCount: 5,
          maxPerOption: 2,
        }),
      ],
      { price: "100.00" },
    )
    // ราคาแยกหักราคาที่บวก 35, 30, 60 จึงเป็น 30×2 + 35×2 + 60 − 100 ส่วนที่บวกมากสุดคือ 20×2 + 5×2
    expect(set).toMatchObject({ minSaving: "90.00", maxPrice: "150.00" })
  })

  it("แพงกว่าซื้อแยกเป็นค่าติดลบ และไม่นับตัวที่ลบแล้วแต่ยังนับตัวที่ปิดขาย", async () => {
    const [a, b, c] = await priced(["10.00", "30.00", "20.00"])
    const { id } = await create([group([option(a), option(b, { extraPrice: "7" }), option(c)])], {
      price: "50.00",
    })
    expect(await read(id)).toMatchObject({ minSaving: "-30.00", maxPrice: "64.00" })

    await setSku(a, { deletedAt: new Date() })
    await setSku(c, { status: "INACTIVE" })
    expect(await read(id)).toMatchObject({ minSaving: "-10.00", maxPrice: "64.00" })
  })

  it("เป็น null เมื่อตัวที่ยังไม่ลบไม่พอให้เลือกครบ", async () => {
    const [a] = await priced(["10.00"])
    const { id } = await create([group([option(a)])])
    await setSku(a, { deletedAt: new Date() })
    expect(await read(id)).toMatchObject({ minSaving: null, maxPrice: null })
  })
})

it("ใช้รูปของเซ็ตอื่นไม่ได้ แต่บันทึกรูปเดิมของตัวเองได้", async () => {
  const [a] = await createSkus([9])
  const groups = [group([option(a)])]
  const imagePath = setImagePath()
  const { id, updatedAt } = await create(groups, { imagePath })

  const res = await agent.post(PATH).send(setBody(groups, { name: "อื่น", imagePath }))
  expect(res.status).toBe(409)
  expect(res.body.message).toBe("รูปนี้ถูกใช้กับเซ็ตอื่นแล้ว กรุณาอัปโหลดใหม่")
  await agent
    .put(`${PATH}/${id}`)
    .send({ ...setBody(groups, { imagePath }), updatedAt })
    .expect(200)
})

it("สิทธิ์: ทุก role ดูได้ แต่สร้าง แก้ ปิดขาย และลบได้เฉพาะแอดมินกับผู้จัดการ", async () => {
  const [a] = await createSkus([9])
  const groups = [group([option(a)])]

  for (const { role, agent: user } of [{ role: "ADMIN", agent }, ...others]) {
    const canWrite = role === "ADMIN" || role === "MANAGER"
    const { id, updatedAt } = await create(groups, { name: `ของ ${role}` })
    const url = `${PATH}/${id}`
    const statuses = [
      await user.get(PATH),
      await user.get(url),
      await user.post(PATH).send(setBody(groups, { name: `ใหม่ ${role}` })),
      await user.put(url).send({ ...setBody(groups, { name: `แก้ ${role}` }), updatedAt }),
      await user.patch(`${url}/status`).send({ status: "INACTIVE" }),
      await user.delete(url),
    ].map(({ status }) => status)

    expect([role, ...statuses]).toEqual([
      role,
      ...(canWrite ? [200, 200, 201, 200, 200, 204] : [200, 200, 403, 403, 403, 403]),
    ])
    if (!canWrite) expect(await read(id)).toMatchObject({ updatedAt, name: `ของ ${role}` })
  }
})
