import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import {
  createCategory,
  createSku,
  imagePath,
  login,
  prisma,
  productBody,
  resetShop,
} from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

const NUL = "\u0000"
const ZERO_WIDTH_SPACE = "\u200b"

const option = (overrides: Record<string, unknown> = {}) => ({
  name: "แดง",
  code: "RED",
  colorHex: null,
  ...overrides,
})

const attributeBody = (overrides: Record<string, unknown> = {}) => ({
  name: "สี",
  code: "COLOR",
  options: [option()],
  ...overrides,
})

const masterData: [string, (code?: string) => object][] = [
  ["/api/v1/product-categories", (code = "A") => ({ slug: code.toLowerCase().replace("_", "-") })],
  ["/api/v1/product-tags", () => ({})],
  ["/api/v1/variant-attributes", (code = "COLOR") => ({ code, options: [option()] })],
]

describe.each(masterData)("%s", (path, restOf) => {
  const rest = restOf()

  it.each([
    ["มีอักขระควบคุม", `ก${NUL}ข`],
    ["ขึ้นบรรทัดใหม่", "ก\nข"],
    ["มองไม่เห็น", ZERO_WIDTH_SPACE],
  ])("ชื่อ%sตอบ 400", async (_label, name) => {
    await agent
      .post(path)
      .send({ ...rest, name })
      .expect(400)
  })

  it("เก็บชื่อเป็น Unicode NFC และรับอีโมจิ", async () => {
    const res = await agent
      .post(path)
      .send({ ...rest, name: "Cafe\u0301 👩‍🍳" })
      .expect(201)
    expect(res.body.data.name).toBe("Caf\u00e9 👩‍🍳")
  })

  it("ชื่อต่างแค่ตัวพิมพ์ตอบ 409", async () => {
    await agent
      .post(path)
      .send({ ...rest, name: "Cake" })
      .expect(201)
    const res = await agent.post(path).send({ ...restOf("OTHER"), name: "cAKE" })
    expect(res.status).toBe(409)
    expect(res.body.message).toBe("ชื่อนี้ถูกใช้แล้ว")
  })

  it("% และ _ ในชื่อไม่ใช่ตัวแทนอักขระอื่น", async () => {
    await agent
      .post(path)
      .send({ ...rest, name: "A1B" })
      .expect(201)
    await agent
      .post(path)
      .send({ ...restOf("CODE_2"), name: "a_b" })
      .expect(201)
    await agent
      .post(path)
      .send({ ...restOf("CODE_3"), name: "%" })
      .expect(201)
  })

  it("field ที่ไม่รู้จักตอบ 400", async () => {
    await agent
      .post(path)
      .send({ ...rest, name: "ก", extra: 1 })
      .expect(400)
  })

  it("คำค้นมีอักขระควบคุมตอบ 400", async () => {
    await agent.get(`${path}/options`).query({ search: NUL }).expect(400)
  })

  it("เลขหน้าที่ใหญ่เกินไปตอบ 400", async () => {
    await agent.get(path).query({ page: Number.MAX_SAFE_INTEGER }).expect(400)
  })
})

describe.each([
  ["/api/v1/product-categories", (slug: string) => ({ slug })],
  ["/api/v1/product-tags", () => ({})],
])("PUT %s/:id", (path, extra) => {
  it("เปลี่ยนตัวพิมพ์ของชื่อตัวเองได้ แต่ซ้ำกับรายการอื่นไม่ได้", async () => {
    const { body } = await agent
      .post(path)
      .send({ name: "Cake", ...extra("a") })
      .expect(201)
    await agent
      .post(path)
      .send({ name: "Bread", ...extra("b") })
      .expect(201)

    const url = `${path}/${body.data.id}`
    const renamed = await agent
      .put(url)
      .send({ name: "CAKE", ...extra("a"), updatedAt: body.data.updatedAt })
      .expect(200)
    const { updatedAt } = renamed.body.data
    await agent
      .put(url)
      .send({ name: "bread", ...extra("a"), updatedAt })
      .expect(409, { message: "ชื่อนี้ถูกใช้แล้ว" })
    await agent
      .put(url)
      .send({ name: "CAKE", ...extra("a"), updatedAt, extra: 1 })
      .expect(400)
  })
})

describe.each(["/api/v1/product-categories", "/api/v1/variant-attributes"])("GET %s", (path) => {
  const start = "2026-01-01"
  const end = "2026-01-31"

  it.each([
    ["ส่งแค่วันเริ่ม", { startDate: start }, 400],
    ["ส่งแค่วันสิ้นสุด", { endDate: end }, 400],
    ["วันเริ่มอยู่หลังวันสิ้นสุด", { startDate: end, endDate: start }, 400],
    ["วันเดียวกัน", { startDate: start, endDate: start }, 200],
    ["เรียงถูก", { startDate: start, endDate: end }, 200],
    ["มีเวลาติดมา", { startDate: `${start}T00:00:00.000Z`, endDate: `${end}T00:00:00.000Z` }, 400],
    ["วันที่ไม่มีจริง", { startDate: "2026-02-30", endDate: "2026-03-01" }, 400],
    ["ชื่อมีอักขระควบคุม", { name: NUL }, 400],
  ])("%s", async (_label, query, status) => {
    await agent.get(path).query(query).expect(status)
  })
})

describe("POST /variant-attributes", () => {
  const options = (count: number) =>
    Array.from({ length: count }, (_, i) => option({ name: `ค่า ${i}`, code: `C${i}` }))

  it.each([
    ["CIRCLE มีสี", { type: "CIRCLE", options: [option({ colorHex: "#FF0000" })] }, 201],
    ["CIRCLE ไม่มีสี", { type: "CIRCLE" }, 400],
    ["สีผิดรูปแบบ", { type: "CIRCLE", options: [option({ colorHex: "red" })] }, 400],
    ["TEXT มีสี", { type: "TEXT", options: [option({ colorHex: "#FF0000" })] }, 400],
    [
      "ชื่อค่าต่างแค่ตัวพิมพ์",
      { options: [option({ name: "Red" }), option({ name: "red", code: "RED2" })] },
      400,
    ],
    ["50 ค่า", { options: options(50) }, 201],
    ["51 ค่า", { options: options(51) }, 400],
    ["field แปลกในค่า", { options: [option({ sortOrder: 0 })] }, 400],
  ])("%s", async (_label, overrides, status) => {
    await agent.post("/api/v1/variant-attributes").send(attributeBody(overrides)).expect(status)
  })

  it.each([
    ["ไม่ส่งรหัสคุณลักษณะ", { code: undefined }, "code"],
    ["รหัสคุณลักษณะว่าง", { code: " " }, "code"],
    ["รหัสคุณลักษณะเป็น null", { code: null }, "code"],
    ["รหัสคุณลักษณะภาษาไทย", { code: "สี" }, "code"],
    ["รหัสคุณลักษณะมีขีด", { code: "CAKE-SIZE" }, "code"],
    ["รหัสคุณลักษณะ 21 ตัว", { code: "A".repeat(21) }, "code"],
    ["ตัวอักษรที่กลายเป็น A–Z เมื่อแปลงตัวพิมพ์", { code: "ß" }, "code"],
    ["ไม่ส่งรหัสตัวเลือก", { options: [option({ code: undefined })] }, "options.0.code"],
    ["รหัสตัวเลือกภาษาไทย", { options: [option({ code: "แดง" })] }, "options.0.code"],
    ["รหัสตัวเลือกมี _", { options: [option({ code: "RED_1" })] }, "options.0.code"],
    ["รหัสตัวเลือก 11 ตัว", { options: [option({ code: "A".repeat(11) })] }, "options.0.code"],
    [
      "รหัสตัวเลือกซ้ำ ต่างแค่ตัวพิมพ์",
      { options: [option(), option({ name: "ชมพู", code: "red" })] },
      "options.1.code",
    ],
  ])("%s ตอบ 400 ที่ช่องนั้น", async (_label, overrides, field) => {
    const res = await agent
      .post("/api/v1/variant-attributes")
      .send(attributeBody(overrides))
      .expect(400)
    expect(res.body.errors).toEqual([expect.objectContaining({ field })])
  })

  it("รหัสยาวสุดที่รับได้ และแปลงเป็นตัวพิมพ์ใหญ่", async () => {
    const code = `size_${"1".repeat(15)}`
    const res = await agent
      .post("/api/v1/variant-attributes")
      .send(attributeBody({ code: ` ${code} `, options: [option({ code: "abcdefgh12" })] }))
      .expect(201)
    expect(res.body.data).toMatchObject({
      code: code.toUpperCase(),
      options: [{ code: "ABCDEFGH12" }],
    })
  })
})

describe("POST /products", () => {
  const sku = (overrides: Record<string, unknown> = {}) => ({
    sku: "CHOC-1",
    price: "1.00",
    initialStock: 1,
    ...overrides,
  })

  it.each([
    ["ราคา 0", { skus: [sku({ price: "0.00" })] }, 400],
    ["ราคา 0.01", { skus: [sku({ price: "0.01" })] }, 201],
    ["เปิดขายแต่ SKU ปิดหมด", { skus: [sku({ status: "INACTIVE" })] }, 400],
    ["ปิดขายและ SKU ปิดหมด", { status: "INACTIVE", skus: [sku({ status: "INACTIVE" })] }, 201],
    ["รายละเอียดหลายบรรทัด", { description: "ก\nข" }, 201],
    ["รายละเอียดมี NUL", { description: NUL }, 400],
    ["รหัส SKU มี NUL", { skus: [sku({ sku: `A${NUL}` })] }, 400],
    ["field แปลก", { extra: 1 }, 400],
    ["field แปลกใน SKU", { skus: [sku({ extra: 1 })] }, 400],
    ["field แปลกในรูป", { images: [{ path: imagePath(), sortOrder: 0, url: "x" }] }, 400],
  ])("%s", async (_label, overrides, status) => {
    const category = await createCategory()
    await agent.post("/api/v1/products").send(productBody(category.id, overrides)).expect(status)
  })

  it("รหัส SKU ต่างแค่ตัวพิมพ์ตอบ 409 แต่ _ ไม่ใช่ตัวแทนอักขระอื่น", async () => {
    await createSku(1, "CHOC-1")
    const category = await prisma.productCategory.findFirstOrThrow()
    const send = (code: string) =>
      agent
        .post("/api/v1/products")
        .send(productBody(category.id, { slug: "other", skus: [sku({ sku: code })] }))

    const res = await send("choc-1")
    expect(res.status).toBe(409)
    expect(res.body.message).toBe("รหัส SKU นี้ถูกใช้แล้ว")
    await send("CHOC_1").expect(201)
  })

  it("หมวดหมู่ที่ปิดใช้งานตอบ 400", async () => {
    const category = await prisma.productCategory.create({
      data: { name: "ปิด", status: "INACTIVE" },
    })
    const res = await agent.post("/api/v1/products").send(productBody(category.id))
    expect(res.status).toBe(400)
    expect(res.body.message).toBe("หมวดหมู่นี้ถูกปิดใช้งาน")
  })

  it("แท็กที่ปิดใช้งานตอบ 400", async () => {
    const category = await createCategory()
    const tag = await prisma.productTag.create({ data: { name: "ปิด", status: "INACTIVE" } })
    const res = await agent
      .post("/api/v1/products")
      .send(productBody(category.id, { tagIds: [tag.id] }))
    expect(res.status).toBe(400)
    expect(res.body.message).toBe("มีแท็กที่ถูกปิดใช้งาน")
  })
})

describe("POST /inventory/adjustments", () => {
  it.each([
    ["รับเข้าจนเท่าค่าสูงสุด", 999_999, "RESTOCK", 201],
    ["รับเข้าเกินค่าสูงสุด", 1_000_000, "RESTOCK", 409],
    ["รับเข้าเกินค่าที่ฐานข้อมูลเก็บได้", 2_147_483_647, "RESTOCK", 409],
    ["ของเดิมเกินแล้วยังปรับลดได้", 1_000_002, "DAMAGED", 201],
  ])("%s", async (_label, stock, type, status) => {
    const { id: skuId } = await createSku(stock)
    await agent
      .post("/api/v1/inventory/adjustments")
      .send({ skuId, type, quantity: 1 })
      .expect(status)
  })

  it.each([
    ["หมายเหตุหลายบรรทัด", { note: "ก\nข" }, 201],
    ["หมายเหตุมี NUL", { note: NUL }, 400],
    ["field แปลก", { extra: 1 }, 400],
  ])("%s", async (_label, extra, status) => {
    const { id: skuId } = await createSku(1)
    await agent
      .post("/api/v1/inventory/adjustments")
      .send({ skuId, type: "RESTOCK", quantity: 1, ...extra })
      .expect(status)
  })
})
