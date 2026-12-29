import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { login, prisma, resetShop } from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

/** สินค้า 3 ชิ้นใช้หมวดหมู่ แท็ก และตัวเลือกเดียวกัน โดยชิ้นสุดท้ายถูกลบแล้ว */
const seed = async () => {
  const category = await prisma.productCategory.create({ data: { name: "ใช้แล้ว" } })
  const tag = await prisma.productTag.create({ data: { name: "ใช้แล้ว" } })
  const attribute = await prisma.variantAttribute.create({
    data: {
      name: "ใช้แล้ว",
      options: { create: [{ name: "เล็ก" }, { name: "กลาง" }, { name: "ใหญ่" }] },
    },
  })

  await prisma.productCategory.create({ data: { name: "ว่าง" } })
  await prisma.productTag.create({ data: { name: "ว่าง" } })
  await prisma.variantAttribute.create({ data: { name: "ว่าง" } })

  for (const [slug, deletedAt] of [
    ["a", null],
    ["b", null],
    ["deleted", new Date()],
  ] as const) {
    await prisma.product.create({
      data: {
        name: slug,
        slug,
        deletedAt,
        categoryId: category.id,
        tags: { connect: { id: tag.id } },
        attributes: { create: { attributeId: attribute.id } },
      },
    })
  }
}

describe.each([
  ["/api/v1/product-categories", { productCount: 2 }, { productCount: 0 }],
  ["/api/v1/product-tags", { productCount: 2 }, { productCount: 0 }],
  [
    "/api/v1/variant-attributes",
    { productCount: 2, optionCount: 3 },
    { productCount: 0, optionCount: 0 },
  ],
])("GET %s", (path, used, empty) => {
  it("นับเฉพาะสินค้าที่ยังไม่ถูกลบ", async () => {
    await seed()

    const res = await agent.get(path).query({ page: 1, limit: 10 }).expect(200)
    const rowOf = (name: string) => res.body.data.find((r: { name: string }) => r.name === name)

    expect(rowOf("ใช้แล้ว")).toMatchObject(used)
    expect(rowOf("ว่าง")).toMatchObject(empty)
    expect(rowOf("ใช้แล้ว")).not.toHaveProperty("_count")
  })
})
