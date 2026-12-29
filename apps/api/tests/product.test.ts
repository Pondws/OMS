import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { createCategory, imagePath, login, prisma, productBody, resetShop } from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]
let userId: string

beforeAll(async () => {
  ;({ agent, userId } = await login())
})
beforeEach(resetShop)

describe("POST /products", () => {
  it("สร้างสินค้าและบันทึกสต็อกเริ่มต้นเฉพาะ SKU ที่มีสต็อก", async () => {
    const category = await createCategory()
    const attribute = await prisma.variantAttribute.create({
      data: { name: "ขนาด", options: { create: [{ name: "1 ปอนด์" }, { name: "2 ปอนด์" }] } },
      include: { options: true },
    })
    const [one, two] = attribute.options

    const res = await agent.post("/api/v1/products").send(
      productBody(category.id, {
        attributes: [{ attributeId: attribute.id, optionIds: [one.id, two.id] }],
        skus: [
          { sku: "CHOC-1", price: "350.00", initialStock: 10, optionIds: [one.id] },
          { sku: "CHOC-2", price: "650.00", initialStock: 0, optionIds: [two.id] },
        ],
      }),
    )

    expect(res.status).toBe(201)
    expect(res.body.data.skus).toHaveLength(2)

    const movements = await prisma.stockMovement.findMany({ include: { sku: true } })
    expect(movements).toHaveLength(1)
    expect(movements[0]).toMatchObject({
      delta: 10,
      stockAfter: 10,
      reason: "INITIAL",
      createdById: userId,
      sku: { sku: "CHOC-1", stock: 10 },
    })
  })

  it("ตอบชื่อ field ใหม่ และสต็อกเรียง variantLabel ตามลำดับตัวเลือก", async () => {
    const category = await createCategory()
    const create = async (name: string, code: string, option: string) => {
      const body = { name, code, options: [{ name: option, code: "A", colorHex: null }] }
      const res = await agent.post("/api/v1/variant-attributes").send(body).expect(201)
      return res.body.data
    }
    const size = await create("ขนาด", "SIZE", "1 ปอนด์")
    const color = await create("สี", "COLOR", "แดง")

    const detail = await agent.get(`/api/v1/variant-attributes/${size.id}`).expect(200)
    expect(detail.body.data.options).toEqual([expect.objectContaining({ name: "1 ปอนด์" })])

    const [sizeId, colorId] = [size.options[0].id, color.options[0].id]
    const res = await agent
      .post("/api/v1/products")
      .send(
        productBody(category.id, {
          attributes: [
            { attributeId: color.id, showImage: true, optionIds: [colorId] },
            { attributeId: size.id, optionIds: [sizeId] },
          ],
          // สลับลำดับกับ attributes เพื่อให้เห็นว่าสต็อกเรียงตาม attributes
          skus: [{ sku: "CHOC-1", price: "350.00", initialStock: 1, optionIds: [sizeId, colorId] }],
          imageGroups: [{ optionIds: [colorId], images: [{ path: imagePath(), sortOrder: 0 }] }],
        }),
      )
      .expect(201)

    const { attributes, skus, imageGroups } = res.body.data
    expect(attributes).toEqual([
      expect.objectContaining({ attributeId: color.id, showImage: true }),
      expect.objectContaining({ attributeId: size.id, showImage: false }),
    ])
    expect([...skus[0].optionIds].sort()).toEqual([sizeId, colorId].sort())
    expect(imageGroups[0].optionIds).toEqual([colorId])

    const list = await agent.get("/api/v1/inventory").expect(200)
    expect(list.body.data[0].variantLabel).toBe("แดง / 1 ปอนด์")
  })

  it("เก็บลำดับ SKU ตามที่ส่งมา และไม่ส่งคอลัมน์ภายใน", async () => {
    const category = await createCategory()
    const attribute = await prisma.variantAttribute.create({
      data: { name: "ขนาด", options: { create: [{ name: "ก" }, { name: "ข" }, { name: "ค" }] } },
      include: { options: true },
    })
    const optionIds = attribute.options.map((o) => o.id)
    const codes = ["B", "C", "A"]

    const res = await agent
      .post("/api/v1/products")
      .send(
        productBody(category.id, {
          attributes: [{ attributeId: attribute.id, optionIds }],
          skus: codes.map((sku, i) => ({
            sku,
            price: "350.00",
            initialStock: 0,
            optionIds: [optionIds[i]],
          })),
        }),
      )
      .expect(201)

    expect(res.body.data.skus.map((s: { sku: string }) => s.sku)).toEqual(codes)
    expect(res.body.data.skus[0]).not.toHaveProperty("sortOrder")
    expect(res.body.data.skus[0]).not.toHaveProperty("deletedAt")

    const saved = await prisma.productSku.findMany({ orderBy: { sortOrder: "asc" } })
    expect(saved.map(({ sku, sortOrder }) => [sku, sortOrder])).toEqual([
      ["B", 0],
      ["C", 1],
      ["A", 2],
    ])
  })

  it.each([
    ["ตัวพิมพ์เล็กและช่องว่างหัวท้าย", " ck-str ", "CK-STR"],
    ["ยาว 20 ตัว", "A".repeat(20), "A".repeat(20)],
    ["ค่าว่าง", "  ", null],
    ["null", null, null],
    ["ไม่ส่งมา", undefined, null],
  ])("รหัสนำหน้า SKU: %s", async (_label, skuPrefix, expected) => {
    const category = await createCategory()
    const res = await agent
      .post("/api/v1/products")
      .send(productBody(category.id, { skuPrefix }))
      .expect(201)
    expect(res.body.data.skuPrefix).toBe(expected)
  })

  it.each(["CK-", "-CK", "CK--STR", "CK STR", "CK_STR", "เค้ก", "ß", "A".repeat(21)])(
    "รหัสนำหน้า SKU ผิดรูปแบบตอบ 400: %j",
    async (skuPrefix) => {
      const category = await createCategory()
      const res = await agent
        .post("/api/v1/products")
        .send(productBody(category.id, { skuPrefix }))
        .expect(400)
      expect(JSON.stringify(res.body)).toContain(
        "รหัสนำหน้า SKU ใช้ได้เฉพาะ A–Z 0–9 และ - คั่นกลาง ไม่เกิน 20 ตัว",
      )
      expect(await prisma.product.count()).toBe(0)
    },
  )

  it("หมวดหมู่ไม่มีจริงตอบ 400", async () => {
    const res = await agent.post("/api/v1/products").send(productBody(randomUUID()))
    expect(res.status).toBe(400)
    expect(res.body.message).toBe("ไม่พบหมวดหมู่นี้")
  })

  it("แท็กไม่มีจริงตอบ 400", async () => {
    const category = await createCategory()
    const res = await agent
      .post("/api/v1/products")
      .send(productBody(category.id, { tagIds: [randomUUID()] }))
    expect(res.status).toBe(400)
    expect(res.body.message).toBe("มีแท็กที่ไม่มีอยู่จริง")
  })

  it.each([
    ["SKU", { slug: "other" }, "รหัส SKU นี้ถูกใช้แล้ว"],
    ["slug", { skus: [{ sku: "OTHER", price: "1.00", initialStock: 1 }] }, "slug นี้ถูกใช้แล้ว"],
  ])("%s ซ้ำตอบ 409 และไม่มีข้อมูลค้าง", async (_label, overrides, message) => {
    const category = await createCategory()
    await agent.post("/api/v1/products").send(productBody(category.id)).expect(201)

    const res = await agent.post("/api/v1/products").send(
      productBody(category.id, {
        images: [{ path: imagePath(), sortOrder: 0 }],
        ...overrides,
      }),
    )

    expect(res.status).toBe(409)
    expect(res.body.message).toBe(message)
    expect(await prisma.product.count()).toBe(1)
    expect(await prisma.stockMovement.count()).toBe(1)
  })

  it("เก็บ path และส่ง url ที่ต่อจาก path ทั้งสินค้าและสต็อก", async () => {
    const category = await createCategory()
    const path = imagePath()
    const res = await agent
      .post("/api/v1/products")
      .send(productBody(category.id, { images: [{ path, sortOrder: 0 }] }))
      .expect(201)

    const url = `http://localhost:54321/storage/v1/object/public/images/${path}`
    expect(res.body.data.images).toEqual([
      { id: expect.any(String), path, url, alt: null, sortOrder: 0 },
    ])
    const list = await agent.get("/api/v1/inventory").expect(200)
    expect(list.body.data[0].product.coverUrl).toBe(url)
  })

  it.each([
    ["URL ภายนอก", "https://example.com/a.webp"],
    ["โฟลเดอร์อื่น", imagePath().replace("products", "avatars")],
    ["ย้อนโฟลเดอร์", `products/../${imagePath()}`],
    ["ไฟล์ -sm", imagePath().replace(".webp", "-sm.webp")],
  ])("path รูปเป็น%s ตอบ 400", async (_label, path) => {
    const category = await createCategory()
    const res = await agent
      .post("/api/v1/products")
      .send(productBody(category.id, { images: [{ path, sortOrder: 0 }] }))
    expect(res.status).toBe(400)
    expect(res.body.errors[0].message).toBe("รูปไม่ถูกต้อง")
  })

  it("รูปที่ใช้กับสินค้าอื่นแล้วตอบ 409", async () => {
    const category = await createCategory()
    await agent.post("/api/v1/products").send(productBody(category.id)).expect(201)
    const res = await agent.post("/api/v1/products").send(
      productBody(category.id, {
        slug: "other",
        skus: [{ sku: "OTHER", price: "1.00", initialStock: 1 }],
      }),
    )
    expect(res.status).toBe(409)
  })

  it.each([
    [1_000_000, 201],
    [1_000_001, 400],
  ])("สต็อกเริ่มต้น %i ตอบ %i", async (initialStock, status) => {
    const category = await createCategory()
    const res = await agent
      .post("/api/v1/products")
      .send(productBody(category.id, { skus: [{ sku: "CHOC-1", price: "1.00", initialStock }] }))
    expect(res.status).toBe(status)
  })
})
