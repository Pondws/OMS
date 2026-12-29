import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { toAppError } from "../src/errors/prisma-error"
import { createCategory, createSku, imagePath, login, prisma, resetShop } from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

const errorOf = async (write: Promise<unknown>) => {
  const error = await write.then(
    () => undefined,
    (e: unknown) => e,
  )
  const appError = toAppError(error)
  return appError && { status: appError.statusCode, message: appError.message }
}

const image = (productId: string, overrides: Record<string, unknown> = {}) => {
  const path = imagePath()
  return { productId, path, url: path, sortOrder: 0, ...overrides }
}

describe("CHECK", () => {
  it("ชื่อว่างของข้อมูลหลักถูกปฏิเสธ", async () => {
    const expected = { status: 400, message: "ชื่อต้องไม่ว่าง" }
    const data = { name: " " }
    expect(await errorOf(prisma.productCategory.create({ data }))).toEqual(expected)
    expect(await errorOf(prisma.productTag.create({ data }))).toEqual(expected)
    expect(await errorOf(prisma.variantAttribute.create({ data }))).toEqual(expected)

    const { id: attributeId } = await prisma.variantAttribute.create({ data: { name: "สี" } })
    expect(await errorOf(prisma.variantOption.create({ data: { name: "", attributeId } }))).toEqual(
      expected,
    )
  })

  it.each([
    [{ stock: -1 }, "สต็อกต้องไม่ติดลบ"],
    [{ price: 0 }, "ราคาต้องมากกว่า 0"],
    [{ compareAtPrice: "350.00" }, "ราคาก่อนลดต้องมากกว่าราคาขาย"],
    [{ sku: " " }, "รหัส SKU ต้องไม่ว่าง"],
  ])("SKU %j ถูกปฏิเสธ", async (data, message) => {
    const { id } = await createSku(1)
    expect(await errorOf(prisma.productSku.update({ where: { id }, data }))).toEqual({
      status: 400,
      message,
    })
  })

  it.each([
    [{ name: "" }, "ชื่อต้องไม่ว่าง"],
    [{ slug: "Bad Slug" }, "slug ไม่ถูกต้อง"],
  ])("สินค้า %j ถูกปฏิเสธ", async (data, message) => {
    const { productId: id } = await createSku(1)
    expect(await errorOf(prisma.product.update({ where: { id }, data }))).toEqual({
      status: 400,
      message,
    })
  })

  it("รหัสสีผิดรูปแบบถูกปฏิเสธ แต่ไม่มีสีได้", async () => {
    const { id: attributeId } = await prisma.variantAttribute.create({ data: { name: "สี" } })
    const create = (name: string, colorHex: string | null) =>
      prisma.variantOption.create({ data: { name, colorHex, attributeId } })

    expect(await errorOf(create("แดง", "red"))).toEqual({
      status: 400,
      message: "รหัสสีไม่ถูกต้อง",
    })
    await create("แดง", "#FF0000")
    await create("ดำ", null)
  })

  it("path ของรูปผิดรูปแบบถูกปฏิเสธ", async () => {
    const { productId } = await createSku(1)
    const data = image(productId, { path: `avatars/${randomUUID()}.webp` })
    expect(await errorOf(prisma.productImage.create({ data }))).toEqual({
      status: 400,
      message: "รูปไม่ถูกต้อง",
    })
  })
})

describe("unique", () => {
  it("ชื่อที่ต่างแค่ตัวพิมพ์ถูกปฏิเสธ", async () => {
    const expected = { status: 409, message: "ชื่อนี้ถูกใช้แล้ว" }
    const [upper, lower] = [{ name: "Cake" }, { name: "cake" }]

    await createCategory(upper.name)
    expect(await errorOf(createCategory(lower.name))).toEqual(expected)
    await prisma.productTag.create({ data: upper })
    expect(await errorOf(prisma.productTag.create({ data: lower }))).toEqual(expected)
    await prisma.variantAttribute.create({ data: upper })
    expect(await errorOf(prisma.variantAttribute.create({ data: lower }))).toEqual(expected)
  })

  it("ชื่อค่าซ้ำได้เมื่ออยู่คนละตัวเลือก", async () => {
    const [a, b] = await Promise.all(
      ["ก", "ข"].map((name) => prisma.variantAttribute.create({ data: { name } })),
    )
    const create = (name: string, attributeId: string) =>
      prisma.variantOption.create({ data: { name, attributeId } })

    await create("Red", a.id)
    await create("red", b.id)
    expect(await errorOf(create("RED", a.id))).toEqual({
      status: 409,
      message: "ชื่อนี้ถูกใช้แล้ว",
    })
  })

  it("รหัส SKU ที่ต่างแค่ตัวพิมพ์ถูกปฏิเสธ", async () => {
    const { productId } = await createSku(1, "CHOC-1")
    const data = { productId, sku: "choc-1", price: "1.00" }
    expect(await errorOf(prisma.productSku.create({ data }))).toEqual({
      status: 409,
      message: "รหัส SKU นี้ถูกใช้แล้ว",
    })
  })

  it("ลำดับรูปหลักซ้ำถูกปฏิเสธ แต่ซ้ำกับรูปในกลุ่มได้", async () => {
    const { productId } = await createSku(1)
    const group = await prisma.productImageGroup.create({ data: { productId } })

    await prisma.productImage.create({ data: image(productId) })
    await prisma.productImage.create({ data: image(productId, { groupId: group.id }) })
    expect(await errorOf(prisma.productImage.create({ data: image(productId) }))).toEqual({
      status: 409,
      message: "ลำดับรูปซ้ำกัน",
    })
  })

  it("บันทึกชื่อที่ต่างแค่ตัวพิมพ์พร้อมกันสำเร็จแค่รายการเดียว", async () => {
    const results = await Promise.all(
      ["cake", "Cake", "CAke", "CAKe", "CAKE"].map((name) =>
        agent.post("/api/v1/product-tags").send({ name }),
      ),
    )
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409])
  })
})

describe("foreign key", () => {
  it("ลบข้อมูลที่สินค้าใช้อยู่ถูกปฏิเสธ", async () => {
    const expected = { status: 409, message: "ลบไม่ได้ เพราะมีสินค้าใช้อยู่" }
    const { id: skuId, productId } = await createSku(1)
    const attribute = await prisma.variantAttribute.create({
      data: {
        name: "ขนาด",
        options: { create: { name: "S", skuValues: { create: { skuId } } } },
        productAttributes: { create: { productId } },
      },
      include: { options: true },
    })
    const [{ id }] = attribute.options

    expect(await errorOf(prisma.variantOption.delete({ where: { id } }))).toEqual(expected)
    expect(await errorOf(prisma.variantOption.deleteMany())).toEqual(expected)
    expect(await errorOf(prisma.variantAttribute.deleteMany())).toEqual(expected)
    expect(await errorOf(prisma.productCategory.deleteMany())).toEqual(expected)
  })

  it("อ้างถึงข้อมูลที่ไม่มีจริง ไม่ใช้ข้อความของการลบ", async () => {
    const { id: skuId } = await createSku(1)
    const data = { skuId, optionId: randomUUID() }
    expect(await errorOf(prisma.productSkuValue.create({ data }))).toBeUndefined()
  })
})
