import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import {
  createCategory,
  imagePath,
  login,
  prisma,
  productBody,
  resetShop,
  waitUntilBlocked,
} from "./helpers/db"

const PATH = "/api/v1/variant-attributes"
const STALE_MESSAGE = "มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่"

type Option = {
  id: string
  name: string
  code: string | null
  colorHex: string | null
  sortOrder: number
}
type Attribute = {
  id: string
  name: string
  code: string | null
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

/** รหัสตัวเลือกเป็น O1, O2, … ตามลำดับ */
const createAttribute = async (
  optionNames: string[],
  name = "ขนาด",
  code = "SIZE",
): Promise<Attribute> => {
  const options = optionNames.map((option, index) => ({
    name: option,
    code: `O${index + 1}`,
    colorHex: null,
  }))
  const res = await agent.post(PATH).send({ name, code, options }).expect(201)
  return res.body.data
}

const keep = ({ id, name, code, colorHex }: Option) => ({ id, name, code, colorHex })

const putBody = (attribute: Attribute, overrides: Record<string, unknown> = {}) => ({
  name: attribute.name,
  code: attribute.code,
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
      options: [keep(l), { name: "XL", code: "XL", colorHex: null }, { ...keep(s), name: "เล็ก" }],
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
        { ...keep(s), name: "M" },
        { ...keep(m), name: "S" },
      ],
    }).expect(200)

    expect(res.body.data.options).toEqual([
      expect.objectContaining({ id: s.id, name: "M" }),
      expect.objectContaining({ id: m.id, name: "S" }),
    ])
  })

  it("แก้ 50 ตัวเลือกด้วยคำสั่งเดียว ทั้งสลับชื่อ รหัส และลำดับ โดย SKU ยังผูกกับ id เดิม", async () => {
    const attribute = await createAttribute(Array.from({ length: 50 }, (_, i) => `ตัวเลือก ${i + 1}`))
    const productId = await createProductUsing(attribute)
    const before = await productSnapshot(productId)
    const past = new Date("2026-01-01T00:00:00.000Z")
    await prisma.variantOption.updateMany({ data: { createdAt: past, updatedAt: past } })

    // สองตัวแรกมีสินค้าใช้อยู่ จึงสลับได้เฉพาะชื่อ
    const { options } = attribute
    const edited = options
      .map((option, index) => ({
        ...keep(option),
        name: options[49 - index].name,
        code: index < 2 || index > 47 ? option.code : options[49 - index].code,
        colorHex: index % 2 ? "#FF0000" : "#00ff00",
      }))
      .reverse()
    const startedAt = Date.now()
    const res = await put(attribute, { type: "CIRCLE", options: edited }).expect(200)

    expect(res.body.data.options.map(keep)).toEqual(edited)
    expect(res.body.data.options.map((o: Option) => o.sortOrder)).toEqual(
      edited.map((_, index) => index + 1),
    )
    expect(await productSnapshot(productId)).toEqual(before)

    const rows = await prisma.variantOption.findMany()
    for (const { createdAt, updatedAt } of rows) {
      expect(createdAt).toEqual(past)
      expect(updatedAt.getTime()).toBeGreaterThanOrEqual(startedAt)
      expect(updatedAt.getTime()).toBeLessThanOrEqual(Date.now())
    }
    // cmin คือลำดับคำสั่งใน transaction ที่เขียนแถวนั้น
    const [{ statements }] = await prisma.$queryRaw<{ statements: number }[]>`
      SELECT count(DISTINCT cmin::text)::int AS statements FROM variant_option
    `
    expect(statements).toBe(1)
  })

  it("สลับชื่อและรหัสพร้อมกัน ล้างสี และเพิ่มตัวใหม่ โดยไม่แตะคุณลักษณะอื่น", async () => {
    const other = await createAttribute(["S", "M"], "อื่น", "OTHER")
    const created = await createAttribute(["S", "M"])
    const colored = await put(created, {
      type: "CIRCLE",
      options: created.options.map((option) => ({ ...keep(option), colorHex: "#FF0000" })),
    }).expect(200)
    const attribute: Attribute = colored.body.data
    const [s, m] = attribute.options
    const otherBefore = await detailOf(other.id)

    const options = [
      { ...keep(s), name: m.name, code: m.code, colorHex: null },
      { name: "L", code: "L", colorHex: null },
      { ...keep(m), name: s.name, code: s.code, colorHex: null },
    ]
    const res = await put(attribute, { type: "TEXT", options }).expect(200)

    expect(res.body.data.options).toMatchObject(options)
    expect(await detailOf(other.id)).toEqual(otherBefore)
  })

  it("เปลี่ยนแค่ตัวพิมพ์ของชื่อคุณลักษณะและตัวเลือกได้", async () => {
    const attribute = await createAttribute(["s"], "size")
    const [option] = attribute.options

    const res = await put(attribute, {
      name: "Size",
      options: [{ ...keep(option), name: "S" }],
    }).expect(200)

    expect(res.body.data).toMatchObject({ name: "Size", options: [{ id: option.id, name: "S" }] })
  })

  it("ใส่ชื่อและรหัสของตัวที่ลบให้ตัวเลือกใหม่ได้ในคำขอเดียว", async () => {
    const attribute = await createAttribute(["S", "M"])
    const res = await put(attribute, {
      options: [keep(attribute.options[0]), { name: "M", code: "O2", colorHex: null }],
    }).expect(200)

    expect(res.body.data.options[1]).toMatchObject({ name: "M", code: "O2" })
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
        { ...keep(m), name: "แดง", colorHex: "#FF0000" },
        { ...keep(s), name: "ดำ", colorHex: "#000000" },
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
          { name: "XL", code: "XL", colorHex: null },
        ],
      }).expect(409)

      expect(res.body).toEqual({ message, code: "STALE" })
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
    expect(res.body.message).toBe('ลบ "L" ไม่ได้ เพราะมีสินค้าใช้อยู่')
    const after = await detailOf(attribute.id)
    expect(after.updatedAt).toBe(before.updatedAt)
    expect(after.options.map((option: Option) => option.name)).toEqual(["S", "M", "L"])
  })

  it("updatedAt เก่าตอบ 409 และไม่ทับของที่บันทึกไปแล้ว", async () => {
    const attribute = await createAttribute(["S"])
    await put(attribute, { name: "คนแรก" }).expect(200)

    const res = await put(attribute, { name: "คนที่สอง" }).expect(409)

    expect(res.body).toEqual({ message: STALE_MESSAGE, code: "STALE" })
    expect((await detailOf(attribute.id)).name).toBe("คนแรก")
  })

  it("แก้แค่ตัวเลือก updatedAt ก็เปลี่ยน คนที่โหลดไว้ก่อนจึงได้ 409", async () => {
    const attribute = await createAttribute(["S"])
    const options = [keep(attribute.options[0]), { name: "M", code: "M", colorHex: null }]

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
    const other = await createAttribute(["แดง"], "สี", "COLOR")
    const [s] = attribute.options
    const before = await detailOf(attribute.id)

    for (const options of [
      [keep(s), { ...keep(other.options[0]), name: "ใหม่", code: "NEW" }],
      [keep(s), { ...keep(s), id: randomUUID(), name: "ใหม่" }],
      [keep(s), { ...keep(s), name: "ใหม่", code: "NEW" }],
    ]) {
      await put(attribute, { options }).expect(400)
    }

    expect(await detailOf(attribute.id)).toEqual(before)
    expect((await detailOf(other.id)).options).toHaveLength(1)
  })

  it("ชื่อซ้ำกับคุณลักษณะอื่นตอบ 409 ไม่พบตอบ 404", async () => {
    const attribute = await createAttribute(["S"], "size")
    await createAttribute(["แดง"], "Color", "COLOR")

    const res = await put(attribute, { name: "color" }).expect(409)
    expect(res.body).toEqual({ message: "ชื่อนี้ถูกใช้แล้ว" })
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
          { name: "a", code: "A", colorHex: null },
          { name: "A", code: "B", colorHex: null },
        ],
      },
    ],
    ["id ตัวเลือกไม่ใช่ uuid", { options: [{ id: "abc", name: "S", code: "S", colorHex: null }] }],
  ])("%s ตอบ 400", async (_label, overrides) => {
    await put(await createAttribute(["S"]), overrides).expect(400)
  })

  it("id ใน path ไม่ใช่ uuid ตอบ 400", async () => {
    await agent.put(`${PATH}/abc`).send({}).expect(400)
  })
})

describe("รหัสของคุณลักษณะและตัวเลือก", () => {
  const clearCodes = async ({ id }: Attribute): Promise<Attribute> => {
    await prisma.variantAttribute.update({
      where: { id },
      data: { code: null, options: { updateMany: { where: {}, data: { code: null } } } },
    })
    return detailOf(id)
  }

  const codesOf = ({ code, options }: Attribute) => [code, ...options.map((o) => o.code)]

  it("ยังไม่มีสินค้าใช้ เปลี่ยนรหัสได้ และเก็บเป็นตัวพิมพ์ใหญ่", async () => {
    const attribute = await createAttribute(["S"])
    const res = await put(attribute, {
      code: "cake_size",
      options: [{ ...keep(attribute.options[0]), code: "2lb" }],
    }).expect(200)

    expect(codesOf(res.body.data)).toEqual(["CAKE_SIZE", "2LB"])
    expect(await detailOf(attribute.id)).toEqual(res.body.data)
  })

  it("สลับรหัสของสองตัวเลือกได้ในคำขอเดียว", async () => {
    const attribute = await createAttribute(["S", "M"])
    const [s, m] = attribute.options

    const res = await put(attribute, {
      options: [
        { ...keep(s), code: m.code },
        { ...keep(m), code: s.code },
      ],
    }).expect(200)

    expect(codesOf(res.body.data)).toEqual(["SIZE", "O2", "O1"])
  })

  it("รหัสคุณลักษณะซ้ำกับรายการอื่นตอบ 409 ที่ช่องรหัส ทั้งตอนสร้างและแก้ไข", async () => {
    await createAttribute(["S"])
    const other = await createAttribute(["แดง"], "สี", "COLOR")
    const expected = {
      message: "รหัสนี้ถูกใช้แล้ว",
      errors: [{ field: "code", message: "รหัสนี้ถูกใช้แล้ว" }],
    }

    const updated = await put(other, { code: "size" }).expect(409)
    expect(updated.body).toEqual(expected)
    const options = [{ name: "S", code: "S", colorHex: null }]
    const created = await agent.post(PATH).send({ name: "ใหม่", code: "size", options }).expect(409)
    expect(created.body).toEqual(expected)
  })

  it("สร้างรหัสเดียวกันพร้อมกันสำเร็จแค่รายการเดียว ที่เหลือได้ 409 ที่ช่องรหัส", async () => {
    const options = [{ name: "S", code: "S", colorHex: null }]
    const results = await Promise.all(
      ["ก", "ข", "ค", "ง"].map((name) => agent.post(PATH).send({ name, code: "SIZE", options })),
    )

    expect(results.map((res) => res.status).sort()).toEqual([201, 409, 409, 409])
    for (const { body } of results.filter((res) => res.status === 409)) {
      expect(body.errors).toEqual([{ field: "code", message: "รหัสนี้ถูกใช้แล้ว" }])
    }
  })

  it("ไม่ส่งรหัสหรือส่งรหัสว่างตอนแก้ไขตอบ 400 และรหัสเดิมยังอยู่", async () => {
    const attribute = await createAttribute(["S"])
    const [s] = attribute.options

    await put(attribute, { code: undefined }).expect(400)
    await put(attribute, { code: null }).expect(400)
    await put(attribute, { options: [{ ...keep(s), code: "" }] }).expect(400)

    expect(codesOf(await detailOf(attribute.id))).toEqual(["SIZE", "O1"])
  })

  it("เปลี่ยนสถานะแล้วรหัสเดิมยังอยู่ และรายการในตารางมีรหัส", async () => {
    const { id } = await createAttribute(["S"])
    const res = await agent.patch(`${PATH}/${id}/status`).send({ status: "INACTIVE" }).expect(200)

    expect(res.body.data.code).toBe("SIZE")
    expect(codesOf(await detailOf(id))).toEqual(["SIZE", "O1"])
    const list = await agent.get(PATH).expect(200)
    expect(list.body.data[0].code).toBe("SIZE")
  })

  describe.each([
    ["สินค้ายังอยู่", null],
    ["สินค้าที่ลบแล้ว", new Date()],
  ])("มีสินค้าใช้อยู่: %s", (_label, deletedAt) => {
    const createUsed = async () => {
      const created = await createAttribute(["S", "M", "L"])
      const id = await createProductUsing(created)
      await prisma.product.update({ where: { id }, data: { deletedAt } })
      return created
    }

    it("เปลี่ยนรหัสคุณลักษณะตอบ 409 และไม่มีอะไรถูกบันทึก", async () => {
      const attribute = await createUsed()
      const before = await detailOf(attribute.id)

      const res = await put(attribute, { name: "ชื่อใหม่", code: "OTHER" }).expect(409)

      expect(res.body).toEqual({
        message: 'เปลี่ยนรหัสของ "ขนาด" ไม่ได้ เพราะมีสินค้าใช้อยู่',
        code: "STALE",
      })
      expect(await detailOf(attribute.id)).toEqual(before)
    })

    it("เปลี่ยนรหัสตัวเลือกที่ SKU หรือกลุ่มรูปใช้ตอบ 409 พร้อมชื่อ", async () => {
      const attribute = await createUsed()
      const before = await detailOf(attribute.id)

      const res = await put(attribute, {
        options: attribute.options.map((o) => ({ ...keep(o), code: `${o.code}X` })),
      }).expect(409)

      expect(res.body).toEqual({
        message: 'เปลี่ยนรหัสของตัวเลือก "S", "M" ไม่ได้ เพราะมีสินค้าใช้อยู่',
        code: "STALE",
      })
      expect(await detailOf(attribute.id)).toEqual(before)
    })

    it("ส่งรหัสเดิมคนละตัวพิมพ์ และเปลี่ยนรหัสของตัวเลือกที่ไม่ได้ใช้ ทำได้", async () => {
      const attribute = await createUsed()
      const [s, m, l] = attribute.options

      const res = await put(attribute, {
        code: "size",
        options: [{ ...keep(s), code: "o1" }, keep(m), { ...keep(l), code: "XL" }],
      }).expect(200)

      expect(codesOf(res.body.data)).toEqual(["SIZE", "O1", "O2", "XL"])
    })

    it("รหัสที่ยังว่างเติมครั้งแรกได้ หลังจากนั้นเปลี่ยนไม่ได้", async () => {
      const attribute = await clearCodes(await createUsed())
      expect(codesOf(attribute)).toEqual([null, null, null, null])

      const codes = ["S", "M", "L"]
      const filled = await put(attribute, {
        code: "SIZE",
        options: attribute.options.map((o, index) => ({ ...keep(o), code: codes[index] })),
      }).expect(200)

      expect(codesOf(filled.body.data)).toEqual(["SIZE", ...codes])
      await put(filled.body.data, { code: "OTHER" }).expect(409)
    })
  })

  it("สินค้าที่กำลังสร้างอยู่ใช้ตัวเลือกนี้ รอจนสร้างเสร็จแล้วตอบ 409", async () => {
    const attribute = await createAttribute(["S"])
    const category = await createCategory()
    const [s] = attribute.options

    // เปลี่ยนเฉพาะรหัสตัวเลือก และไม่ผูกคุณลักษณะ เพื่อให้เห็นว่ารอแถวของตัวเลือกเองด้วย
    const { pending } = await prisma.$transaction(async (tx) => {
      await tx.product.create({
        data: {
          name: "เค้ก",
          slug: "cake",
          categoryId: category.id,
          skus: { create: { sku: "CAKE-1", price: 1, values: { create: { optionId: s.id } } } },
        },
      })
      const pending = put(attribute, { options: [{ ...keep(s), code: "NEW" }] }).then((res) => res)
      await waitUntilBlocked()
      return { pending }
    })

    const res = await pending
    expect(res.status).toBe(409)
    expect(res.body.message).toBe('เปลี่ยนรหัสของตัวเลือก "S" ไม่ได้ เพราะมีสินค้าใช้อยู่')
    expect(codesOf(await detailOf(attribute.id))).toEqual(["SIZE", "O1"])
  })

  it("สร้างสินค้าระหว่างที่กำลังแก้คุณลักษณะ รอจนแก้เสร็จแล้วสร้างได้ โดยไม่ล็อกค้างกัน", async () => {
    const attribute = await createAttribute(["S"])
    const category = await createCategory()
    const [s] = attribute.options
    const body = productBody(category.id, {
      attributes: [{ attributeId: attribute.id, optionIds: [s.id] }],
      skus: [{ sku: "CAKE-1", price: "350.00", initialStock: 1, optionIds: [s.id] }],
    })

    // ล็อกคุณลักษณะก่อนตัวเลือก ลำดับเดียวกับ PUT
    const { pending } = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM variant_attribute FOR UPDATE`
      const pending = agent
        .post("/api/v1/products")
        .send(body)
        .then((res) => res)
      await waitUntilBlocked()
      await tx.$queryRaw`SELECT id FROM variant_option FOR UPDATE NOWAIT`
      await tx.variantOption.update({ where: { id: s.id }, data: { code: "NEW" } })
      return { pending }
    })

    expect((await pending).status).toBe(201)
    const detail = await detailOf(attribute.id)
    expect(detail).toMatchObject({ inUse: true, options: [{ code: "NEW", inUse: true }] })
  })
})

describe("GET /variant-attributes/options", () => {
  it("ส่งรหัสของตัวเลือก ตัวที่ยังไม่มีรหัสเป็น null", async () => {
    await prisma.variantAttribute.create({
      data: {
        name: "ขนาด",
        options: {
          create: [
            { name: "2 ปอนด์", code: "2LB", sortOrder: 1 },
            { name: "3 ปอนด์", sortOrder: 2 },
          ],
        },
      },
    })
    const res = await agent.get(`${PATH}/options`).expect(200)
    expect(res.body.data[0].data.options).toEqual([
      { id: expect.any(String), name: "2 ปอนด์", code: "2LB", colorHex: null },
      { id: expect.any(String), name: "3 ปอนด์", code: null, colorHex: null },
    ])
  })
})

describe("GET /variant-attributes/:id", () => {
  it.each([
    ["สินค้ายังอยู่", null],
    ["สินค้าที่ลบแล้ว", new Date()],
  ])("inUse นับทั้ง SKU และกลุ่มรูป: %s", async (_label, deletedAt) => {
    const attribute = await createAttribute(["S", "M", "L"])
    const id = await createProductUsing(attribute)
    await prisma.product.update({ where: { id }, data: { deletedAt } })

    const { inUse, options } = await detailOf(attribute.id)

    expect(inUse).toBe(true)
    expect(options.map((option: Option & { inUse: boolean }) => option.inUse)).toEqual([
      true,
      true,
      false,
    ])
    expect(options[0]).not.toHaveProperty("_count")
  })

  it("ยังไม่มีสินค้าใช้ inUse เป็น false", async () => {
    const { id } = await createAttribute(["S"])
    const detail = await detailOf(id)
    expect(detail).toMatchObject({ inUse: false, options: [{ inUse: false }] })
    expect(detail).not.toHaveProperty("_count")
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
