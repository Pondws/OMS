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
    const variant = await prisma.productVariant.create({
      data: { name: "ขนาด", variants: { create: [{ name: "1 ปอนด์" }, { name: "2 ปอนด์" }] } },
      include: { variants: true },
    })
    const [one, two] = variant.variants

    const res = await agent.post("/products").send(
      productBody(category.id, {
        options: [{ productVariantId: variant.id, variantIds: [one.id, two.id] }],
        skus: [
          { sku: "CHOC-1", price: "350.00", initialStock: 10, variantIds: [one.id] },
          { sku: "CHOC-2", price: "650.00", initialStock: 0, variantIds: [two.id] },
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

  it("หมวดหมู่ไม่มีจริงตอบ 400", async () => {
    const res = await agent.post("/products").send(productBody(randomUUID()))
    expect(res.status).toBe(400)
    expect(res.body.message).toBe("ไม่พบหมวดหมู่นี้")
  })

  it("แท็กไม่มีจริงตอบ 400", async () => {
    const category = await createCategory()
    const res = await agent
      .post("/products")
      .send(productBody(category.id, { tagIds: [randomUUID()] }))
    expect(res.status).toBe(400)
    expect(res.body.message).toBe("มีแท็กที่ไม่มีอยู่จริง")
  })

  it.each([
    ["SKU", { slug: "other" }, "รหัส SKU นี้ถูกใช้แล้ว"],
    ["slug", { skus: [{ sku: "OTHER", price: "1.00", initialStock: 1 }] }, "slug นี้ถูกใช้แล้ว"],
  ])("%s ซ้ำตอบ 409 และไม่มีข้อมูลค้าง", async (_label, overrides, message) => {
    const category = await createCategory()
    await agent.post("/products").send(productBody(category.id)).expect(201)

    const res = await agent.post("/products").send(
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
      .post("/products")
      .send(productBody(category.id, { images: [{ path, sortOrder: 0 }] }))
      .expect(201)

    const url = `http://localhost:54321/storage/v1/object/public/images/${path}`
    expect(res.body.data.images).toEqual([
      { id: expect.any(String), path, url, alt: null, sortOrder: 0 },
    ])
    const list = await agent.get("/inventory").expect(200)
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
      .post("/products")
      .send(productBody(category.id, { images: [{ path, sortOrder: 0 }] }))
    expect(res.status).toBe(400)
    expect(res.body.errors[0].message).toBe("รูปไม่ถูกต้อง")
  })

  it("รูปที่ใช้กับสินค้าอื่นแล้วตอบ 409", async () => {
    const category = await createCategory()
    await agent.post("/products").send(productBody(category.id)).expect(201)
    const res = await agent.post("/products").send(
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
      .post("/products")
      .send(productBody(category.id, { skus: [{ sku: "CHOC-1", price: "1.00", initialStock }] }))
    expect(res.status).toBe(status)
  })
})
