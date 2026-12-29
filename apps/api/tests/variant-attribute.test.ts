import { randomUUID } from "node:crypto"
import { setTimeout as sleep } from "node:timers/promises"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { createCategory, imagePath, login, prisma, productBody, resetShop } from "./helpers/db"

const PATH = "/api/v1/variant-attributes"
const STALE_MESSAGE = "มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่"

type Option = { id: string; name: string; colorHex: string | null; sortOrder: number }
type Attribute = {
  id: string
  name: string
  type: "TEXT" | "CIRCLE"
  status: "ACTIVE" | "INACTIVE"
  updatedAt: string
  options: Option[]
}

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

const createAttribute = async (optionNames: string[], name = "ขนาด"): Promise<Attribute> => {
  const options = optionNames.map((option) => ({ name: option, colorHex: null }))
  const res = await agent.post(PATH).send({ name, options }).expect(201)
  return res.body.data
}

const keep = ({ id, name, colorHex }: Option) => ({ id, name, colorHex })

const putBody = (attribute: Attribute, overrides: Record<string, unknown> = {}) => ({
  name: attribute.name,
  status: attribute.status,
  type: attribute.type,
  updatedAt: attribute.updatedAt,
  options: attribute.options.map(keep),
  ...overrides,
})

const put = (attribute: Attribute, overrides?: Record<string, unknown>) =>
  agent.put(`${PATH}/${attribute.id}`).send(putBody(attribute, overrides))

const detailOf = async (id: string) => (await agent.get(`${PATH}/${id}`).expect(200)).body.data

/** สินค้าที่ใช้ตัวเลือกแรกใน SKU และตัวเลือกที่สองในกลุ่มรูปเท่านั้น */
const createProductUsing = async (attribute: Attribute) => {
  const category = await createCategory()
  const [inSku, inImageGroup] = attribute.options
  const res = await agent
    .post("/api/v1/products")
    .send(
      productBody(category.id, {
        attributes: [{ attributeId: attribute.id, showImage: true, optionIds: [inSku.id] }],
        skus: [{ sku: "CHOC-1", price: "350.00", initialStock: 10, optionIds: [inSku.id] }],
      }),
    )
    .expect(201)
  await prisma.productImageGroup.create({
    data: {
      productId: res.body.data.id,
      values: { create: { optionId: inImageGroup.id } },
      images: {
        create: { productId: res.body.data.id, path: imagePath(), url: imagePath(), sortOrder: 0 },
      },
    },
  })
  return res.body.data.id as string
}

const productSnapshot = (id: string) =>
  prisma.product.findUniqueOrThrow({
    where: { id },
    include: {
      attributes: true,
      images: { orderBy: { id: "asc" } },
      skus: { include: { values: true, stockMovements: true } },
      imageGroups: { include: { values: true } },
    },
  })

describe("PUT /variant-attributes/:id", () => {
  it("เปลี่ยนชื่อ เพิ่ม ลบ และเรียงใหม่ในคำขอเดียว โดย id เดิมไม่เปลี่ยน", async () => {
    const attribute = await createAttribute(["S", "M", "L"])
    const [s, , l] = attribute.options

    const res = await put(attribute, {
      name: "ไซส์",
      status: "INACTIVE",
      options: [keep(l), { name: "XL", colorHex: null }, { id: s.id, name: "เล็ก", colorHex: null }],
    }).expect(200)

    const expected = [
      { id: l.id, name: "L", sortOrder: 1 },
      { id: expect.any(String), name: "XL", sortOrder: 2 },
      { id: s.id, name: "เล็ก", sortOrder: 3 },
    ].map((option) => expect.objectContaining(option))
    expect(res.body.data).toMatchObject({ id: attribute.id, name: "ไซส์", status: "INACTIVE" })
    expect(res.body.data.options).toEqual(expected)
    expect(await detailOf(attribute.id)).toEqual(res.body.data)
  })

  it("สลับชื่อ S กับ M ได้", async () => {
    const attribute = await createAttribute(["S", "M"])
    const [s, m] = attribute.options

    const res = await put(attribute, {
      options: [
        { id: s.id, name: "M", colorHex: null },
        { id: m.id, name: "S", colorHex: null },
      ],
    }).expect(200)

    expect(res.body.data.options).toEqual([
      expect.objectContaining({ id: s.id, name: "M" }),
      expect.objectContaining({ id: m.id, name: "S" }),
    ])
  })

  it("เปลี่ยนแค่ตัวพิมพ์ของชื่อคุณลักษณะและตัวเลือกได้", async () => {
    const attribute = await createAttribute(["s"], "size")
    const [option] = attribute.options

    const res = await put(attribute, {
      name: "Size",
      options: [{ id: option.id, name: "S", colorHex: null }],
    }).expect(200)

    expect(res.body.data).toMatchObject({ name: "Size", options: [{ id: option.id, name: "S" }] })
  })

  it("ใส่ชื่อของตัวที่ลบให้ตัวเลือกใหม่ได้ในคำขอเดียว", async () => {
    const attribute = await createAttribute(["S", "M"])
    const res = await put(attribute, {
      options: [keep(attribute.options[0]), { name: "M", colorHex: null }],
    }).expect(200)

    expect(res.body.data.options[1].name).toBe("M")
    expect(res.body.data.options[1].id).not.toBe(attribute.options[1].id)
  })

  it("แก้คุณลักษณะที่มีสินค้าใช้อยู่ แล้ว SKU สต็อก และกลุ่มรูปเดิมอยู่ครบ", async () => {
    const attribute = await createAttribute(["S", "M", "L"])
    const productId = await createProductUsing(attribute)
    const before = await productSnapshot(productId)
    const [s, m] = attribute.options

    await put(attribute, {
      name: "สี",
      type: "CIRCLE",
      options: [
        { id: m.id, name: "แดง", colorHex: "#FF0000" },
        { id: s.id, name: "ดำ", colorHex: "#000000" },
      ],
    }).expect(200)

    expect(await productSnapshot(productId)).toEqual(before)
    expect(before.skus[0]).toMatchObject({ stock: 10, values: [{ optionId: s.id }] })
    const list = await agent.get("/api/v1/inventory").expect(200)
    expect(list.body.data[0]).toMatchObject({ stock: 10, variantLabel: "ดำ" })
  })

  describe.each([
    ["สินค้ายังอยู่", null],
    ["สินค้าที่ลบแล้ว", new Date()],
  ])("ลบตัวเลือกที่ใช้อยู่: %s", (_label, deletedAt) => {
    it.each([
      ["SKU", 0, 'ลบ "S" ไม่ได้ เพราะมีสินค้าใช้อยู่'],
      ["กลุ่มรูป", 1, 'ลบ "M" ไม่ได้ เพราะมีสินค้าใช้อยู่'],
    ])("ใช้ใน %s ตอบ 409 และไม่มีอะไรถูกบันทึก", async (_use, removedIndex, message) => {
      const attribute = await createAttribute(["S", "M", "L"])
      const id = await createProductUsing(attribute)
      await prisma.product.update({ where: { id }, data: { deletedAt } })
      const before = await detailOf(attribute.id)

      const kept = attribute.options.filter((_, index) => index !== removedIndex)
      const res = await put(attribute, {
        name: "ชื่อใหม่",
        options: [
          ...kept.map((option) => ({ ...keep(option), name: `${option.name} ใหม่` })),
          { name: "XL", colorHex: null },
        ],
      }).expect(409)

      expect(res.body.message).toBe(message)
      expect(await detailOf(attribute.id)).toEqual(before)
    })
  })

  it("สินค้าเริ่มใช้ตัวเลือกระหว่างที่กำลังลบ ตอบ 409 และไม่มีอะไรถูกบันทึก", async () => {
    const attribute = await createAttribute(["S", "M", "L"])
    const productId = await createProductUsing(attribute)
    const removed = attribute.options[2]
    const before = await detailOf(attribute.id)

    const response = await prisma.$transaction(async (tx) => {
      await tx.productImageGroup.create({
        data: { productId, values: { create: { optionId: removed.id } } },
      })
      const pending = put(attribute, { options: attribute.options.slice(0, 2).map(keep) }).then(
        (res) => res,
      )
      await waitUntilBlocked()
      return { pending }
    })

    const res = await response.pending
    expect(res.status).toBe(409)
    expect(res.body.message).toBe("ลบไม่ได้ เพราะมีสินค้าใช้อยู่")
    const after = await detailOf(attribute.id)
    expect(after.updatedAt).toBe(before.updatedAt)
    expect(after.options.map((option: Option) => option.name)).toEqual(["S", "M", "L"])
  })

  it("updatedAt เก่าตอบ 409 และไม่ทับของที่บันทึกไปแล้ว", async () => {
    const attribute = await createAttribute(["S"])
    await put(attribute, { name: "คนแรก" }).expect(200)

    const res = await put(attribute, { name: "คนที่สอง" }).expect(409)

    expect(res.body.message).toBe(STALE_MESSAGE)
    expect((await detailOf(attribute.id)).name).toBe("คนแรก")
  })

  it("แก้แค่ตัวเลือก updatedAt ก็เปลี่ยน คนที่โหลดไว้ก่อนจึงได้ 409", async () => {
    const attribute = await createAttribute(["S"])
    const options = [keep(attribute.options[0]), { name: "M", colorHex: null }]

    const res = await put(attribute, { options }).expect(200)

    expect(Date.parse(res.body.data.updatedAt)).toBeGreaterThan(Date.parse(attribute.updatedAt))
    await put(attribute).expect(409)
    expect((await detailOf(attribute.id)).options).toHaveLength(2)
  })

  it("updatedAt เปลี่ยนเสมอ แม้ค่าเดิมจะล้ำเวลาของเครื่องที่บันทึก", async () => {
    const attribute = await createAttribute(["S"])
    const updatedAt = new Date(Date.now() + 60_000)
    await prisma.variantAttribute.update({ where: { id: attribute.id }, data: { updatedAt } })

    const res = await put(attribute, { updatedAt: updatedAt.toISOString() }).expect(200)

    expect(Date.parse(res.body.data.updatedAt)).toBeGreaterThan(updatedAt.getTime())
  })

  it("ใช้ updatedAt จากคำตอบบันทึกต่อได้เลย และตรงกับที่ GET ตอบ", async () => {
    const attribute = await createAttribute(["S"])
    const first = await put(attribute, { name: "ครั้งแรก" }).expect(200)
    expect((await detailOf(attribute.id)).updatedAt).toBe(first.body.data.updatedAt)

    const second = await put(first.body.data, { name: "ครั้งที่สอง" }).expect(200)
    expect(second.body.data.name).toBe("ครั้งที่สอง")
  })

  it("ฐานข้อมูลเก็บ updatedAt ไม่ละเอียดกว่ามิลลิวินาทีที่ส่งใน JSON", async () => {
    const attribute = await createAttribute(["S"])
    await prisma.$executeRaw`
      UPDATE variant_attribute SET updated_at = '2026-01-02 03:04:05.678912'
    `
    const [row] = await prisma.$queryRaw<{ precise: boolean }[]>`
      SELECT updated_at = date_trunc('milliseconds', updated_at) AS precise FROM variant_attribute
    `
    expect(row.precise).toBe(true)

    const { updatedAt } = await detailOf(attribute.id)
    expect(updatedAt).toBe("2026-01-02T03:04:05.679Z")
    await put(attribute, { updatedAt }).expect(200)
  })

  it("บันทึกพร้อมกันสำเร็จแค่คำขอเดียว", async () => {
    const attribute = await createAttribute(["S"])
    const results = await Promise.all(["ก", "ข", "ค"].map((name) => put(attribute, { name })))
    expect(results.map((res) => res.status).sort()).toEqual([200, 409, 409])
  })

  it("id ของคุณลักษณะอื่น id ที่ไม่มีจริง หรือ id ซ้ำ ตอบ 400 และไม่มีอะไรถูกบันทึก", async () => {
    const attribute = await createAttribute(["S", "M"])
    const other = await createAttribute(["แดง"], "สี")
    const [s] = attribute.options
    const before = await detailOf(attribute.id)

    for (const options of [
      [keep(s), { ...keep(other.options[0]), name: "ใหม่" }],
      [keep(s), { id: randomUUID(), name: "ใหม่", colorHex: null }],
      [keep(s), { ...keep(s), name: "ใหม่" }],
    ]) {
      await put(attribute, { options }).expect(400)
    }

    expect(await detailOf(attribute.id)).toEqual(before)
    expect((await detailOf(other.id)).options).toHaveLength(1)
  })

  it("ชื่อซ้ำกับคุณลักษณะอื่นตอบ 409 ไม่พบตอบ 404", async () => {
    const attribute = await createAttribute(["S"], "size")
    await createAttribute(["แดง"], "Color")

    const res = await put(attribute, { name: "color" }).expect(409)
    expect(res.body.message).toBe("ชื่อนี้ถูกใช้แล้ว")
    await put({ ...attribute, id: randomUUID() }).expect(404)
  })

  it.each([
    ["TEXT เป็น CIRCLE โดยไม่มีสี", { type: "CIRCLE" }],
    ["ไม่ส่ง updatedAt", { updatedAt: undefined }],
    ["updatedAt ผิดรูปแบบ", { updatedAt: "เมื่อวาน" }],
    // ถ้าใช้ค่าเริ่มต้นแทน คุณลักษณะที่ปิดอยู่จะถูกเปิดโดยไม่รู้ตัว
    ["ไม่ส่ง status", { status: undefined }],
    ["ไม่ส่ง type", { type: undefined }],
    ["ไม่มีตัวเลือก", { options: [] }],
    [
      "ชื่อตัวเลือกซ้ำ",
      {
        options: [
          { name: "a", colorHex: null },
          { name: "A", colorHex: null },
        ],
      },
    ],
    ["id ตัวเลือกไม่ใช่ uuid", { options: [{ id: "abc", name: "S", colorHex: null }] }],
  ])("%s ตอบ 400", async (_label, overrides) => {
    await put(await createAttribute(["S"]), overrides).expect(400)
  })

  it("id ใน path ไม่ใช่ uuid ตอบ 400", async () => {
    await agent.put(`${PATH}/abc`).send({}).expect(400)
  })
})

/** รอจนคำขออื่นติดล็อกของ transaction ที่เปิดอยู่ */
const waitUntilBlocked = async () => {
  for (let attempt = 0; attempt < 60; attempt++) {
    const [{ blocked }] = await prisma.$queryRaw<{ blocked: boolean }[]>`
      SELECT EXISTS (
        SELECT 1 FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'
      ) AS blocked
    `
    if (blocked) return
    await sleep(50)
  }
  throw new Error("ไม่มีคำขอที่ติดล็อก")
}

describe("GET /variant-attributes/:id", () => {
  it.each([
    ["สินค้ายังอยู่", null],
    ["สินค้าที่ลบแล้ว", new Date()],
  ])("inUse นับทั้ง SKU และกลุ่มรูป: %s", async (_label, deletedAt) => {
    const attribute = await createAttribute(["S", "M", "L"])
    const id = await createProductUsing(attribute)
    await prisma.product.update({ where: { id }, data: { deletedAt } })

    const { options } = await detailOf(attribute.id)

    expect(options.map((option: Option & { inUse: boolean }) => option.inUse)).toEqual([
      true,
      true,
      false,
    ])
    expect(options[0]).not.toHaveProperty("_count")
  })
})

describe("PATCH /variant-attributes/:id/status กับฟอร์มที่เปิดค้างไว้", () => {
  it.each([
    ["ปกติ", 0],
    // เครื่องที่บันทึกก่อนหน้านาฬิกาเดินเร็วกว่า
    ["updatedAt เดิมอยู่ในอนาคต", 60_000],
  ])("updatedAt ใหม่กว่าเดิม และ PUT ด้วยค่าเดิมได้ 409: %s", async (_label, ahead) => {
    const created = await createAttribute(["S"])
    await prisma.variantAttribute.update({
      where: { id: created.id },
      data: { updatedAt: new Date(Date.now() + ahead) },
    })
    const loaded: Attribute = await detailOf(created.id)

    const res = await agent
      .patch(`${PATH}/${loaded.id}/status`)
      .send({ status: "INACTIVE" })
      .expect(200)

    expect(Date.parse(res.body.data.updatedAt)).toBeGreaterThan(Date.parse(loaded.updatedAt))
    const stale = await put(loaded).expect(409)
    expect(stale.body.message).toBe(STALE_MESSAGE)
    expect((await detailOf(loaded.id)).status).toBe("INACTIVE")
  })
})
