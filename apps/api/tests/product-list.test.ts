import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { Prisma } from "../generated/prisma/client"
import { createCategory, imagePath, login, prisma, resetShop } from "./helpers/db"

const PATH = "/api/v1/products"

let agent: Awaited<ReturnType<typeof login>>["agent"]
let categoryId: string

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(async () => {
  await resetShop()
  categoryId = (await createCategory()).id
})

type SkuInput = Omit<Prisma.ProductSkuCreateWithoutProductInput, "price"> & { price?: string }

const createProduct = (
  name: string,
  skus: SkuInput[] = [],
  data: Partial<Prisma.ProductUncheckedCreateInput> = {},
) =>
  prisma.product.create({
    data: {
      name,
      slug: randomUUID(),
      categoryId,
      skus: { create: skus.map((sku) => ({ price: "100", ...sku })) },
      ...data,
    },
  })

const list = async (query: Record<string, unknown> = {}) =>
  (await agent.get(PATH).query(query).expect(200)).body

const namesOf = async (query: Record<string, unknown> = {}) =>
  (await list(query)).data.map((row: { name: string }) => row.name)

describe("GET /products", () => {
  it("ส่งเฉพาะข้อมูลที่ตารางใช้ และใช้รูปหลักรูปแรกเป็นรูปปก", async () => {
    const [cover, second] = [imagePath(), imagePath()]
    const product = await createProduct("เค้กส้ม", [{ sku: "OR-1", price: "690.5", stock: 3 }])
    const group = await prisma.productImageGroup.create({ data: { productId: product.id } })
    await prisma.productImage.createMany({
      data: [
        { path: second, sortOrder: 1 },
        { path: cover, sortOrder: 0 },
        { path: imagePath(), sortOrder: 0, groupId: group.id },
      ].map((image) => ({ ...image, url: image.path, productId: product.id })),
    })

    expect(await list({ page: 1, limit: 10 })).toEqual({
      data: [
        {
          id: product.id,
          name: "เค้กส้ม",
          status: "ACTIVE",
          coverUrl: expect.stringMatching(new RegExp(`/${cover}$`)),
          category: { id: categoryId, name: "เค้ก" },
          skuCount: 1,
          minPrice: "690.50",
          maxPrice: "690.50",
          totalStock: 3,
          remainingStock: 3,
          updatedAt: product.updatedAt.toISOString(),
        },
      ],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
  })

  it("ราคาและสต็อกนับเฉพาะ SKU ที่เปิดขาย ส่วนจำนวน SKU และสต็อกที่เหลือนับที่ปิดด้วย แต่ไม่นับที่ลบแล้ว", async () => {
    await createProduct("เค้กส้ม", [
      { sku: "A", price: "1040", stock: 2 },
      { sku: "B", price: "690", stock: 3 },
      { sku: "C", price: "50", stock: 10, status: "INACTIVE" },
      { sku: "D", price: "9000", stock: 100, deletedAt: new Date() },
    ])

    expect((await list()).data[0]).toMatchObject({
      skuCount: 3,
      minPrice: "690.00",
      maxPrice: "1040.00",
      totalStock: 5,
      remainingStock: 15,
    })
  })

  it("ถ้าไม่มี SKU ที่เปิดขาย นับทุก SKU ที่ยังไม่ลบ", async () => {
    await createProduct("เค้กส้ม", [
      { sku: "A", price: "690", stock: 2, status: "INACTIVE" },
      { sku: "B", price: "1040", stock: 3, status: "INACTIVE" },
      { sku: "C", price: "1", stock: 100, deletedAt: new Date() },
    ])

    expect((await list()).data[0]).toMatchObject({
      skuCount: 2,
      minPrice: "690.00",
      maxPrice: "1040.00",
      totalStock: 5,
    })
  })

  it("ไม่มี SKU และรูปเลย ราคาและรูปเป็น null", async () => {
    await createProduct("เค้กส้ม")

    expect((await list()).data[0]).toMatchObject({
      coverUrl: null,
      skuCount: 0,
      minPrice: null,
      maxPrice: null,
      totalStock: 0,
    })
  })

  it("ค้นจากชื่อหรือรหัส SKU โดยไม่สนตัวพิมพ์ และไม่ค้นจาก SKU ที่ลบแล้ว", async () => {
    await createProduct("Chocolate Cake", [
      { sku: "CK-1LB" },
      { sku: "CK-OLD", deletedAt: new Date() },
    ])
    await createProduct("เค้กส้ม", [{ sku: "OR-1" }])

    expect(await namesOf({ search: "chocolate" })).toEqual(["Chocolate Cake"])
    expect(await namesOf({ search: "ส้ม" })).toEqual(["เค้กส้ม"])
    expect(await namesOf({ search: " ck-1 " })).toEqual(["Chocolate Cake"])
    expect(await namesOf({ search: "CK-OLD" })).toEqual([])
    expect(await namesOf({ search: "" })).toHaveLength(2)
  })

  it.each([
    ["%", "ลด 10%", "ลด 100"],
    ["A_B", "A_B", "AXB"],
    ["\\", "A\\B", "AB"],
  ])("%s ในคำค้นเป็นตัวอักษรธรรมดา ทั้งในชื่อและ SKU", async (search, match, other) => {
    await createProduct(match, [{ sku: "1" }])
    await createProduct("ค้นเจอจาก SKU", [{ sku: match }])
    await createProduct(other, [{ sku: other }])

    expect((await namesOf({ search })).sort()).toEqual([match, "ค้นเจอจาก SKU"].sort())
  })

  it("เลือกหมวดหลักได้สินค้าในหมวดย่อยด้วย ส่วนหมวดย่อยได้เฉพาะของตัวเอง", async () => {
    const child = await prisma.productCategory.create({
      data: { name: "เค้กวันเกิด", parentId: categoryId },
    })
    const other = await createCategory("คุกกี้")
    await createProduct("ในหมวดหลัก")
    await createProduct("ในหมวดย่อย", [], { categoryId: child.id })
    await createProduct("หมวดอื่น", [], { categoryId: other.id })

    expect((await namesOf({ categoryId })).sort()).toEqual(["ในหมวดย่อย", "ในหมวดหลัก"].sort())
    expect(await namesOf({ categoryId: child.id })).toEqual(["ในหมวดย่อย"])
  })

  it("ไม่แสดงสินค้าที่ลบแล้ว และกรองตามสถานะร่วมกับคำค้นได้", async () => {
    await createProduct("เค้กส้ม")
    await createProduct("เค้กมะนาว", [], { status: "INACTIVE" })
    await createProduct("คุกกี้", [], { status: "INACTIVE" })
    await createProduct("เค้กที่ลบแล้ว", [{ sku: "DEL" }], { deletedAt: new Date() })

    expect((await list()).meta.total).toBe(3)
    expect(await namesOf({ search: "DEL" })).toEqual([])
    expect(await namesOf({ status: "ACTIVE" })).toEqual(["เค้กส้ม"])
    expect(await namesOf({ status: "INACTIVE", search: "เค้ก" })).toEqual(["เค้กมะนาว"])
  })

  it("เรียงตามแก้ไขล่าสุด เวลาเท่ากันใช้ id และแบ่งหน้าโดยไม่ซ้ำหรือขาด", async () => {
    const updatedAt = new Date("2026-01-01T00:00:00Z")
    const same = await Promise.all(["ก", "ข", "ค"].map((n) => createProduct(n, [], { updatedAt })))
    await createProduct("ใหม่สุด", [], { updatedAt: new Date("2026-02-01T00:00:00Z") })
    const expected = [
      "ใหม่สุด",
      ...same.sort((a, b) => (a.id < b.id ? -1 : 1)).map(({ name }) => name),
    ]

    const pages = await Promise.all([1, 2].map((page) => namesOf({ page, limit: 2 })))
    expect(pages.flat()).toEqual(expected)
    expect((await list({ limit: 2 })).meta).toMatchObject({ total: 4, totalPages: 2 })
  })

  it.each([{ page: 0 }, { limit: 101 }, { status: "DELETED" }, { categoryId: "abc" }])(
    "query ผิด %o ตอบ 400",
    async (query) => {
      await agent.get(PATH).query(query).expect(400)
    },
  )
})
