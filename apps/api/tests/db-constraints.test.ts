import { randomUUID } from "node:crypto"
import { readFileSync } from "node:fs"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import type { Prisma } from "../generated/prisma/client"
import { toAppError } from "../src/errors/prisma-error"
import {
  categoryImagePath,
  createCategory,
  createSku,
  imagePath,
  login,
  prisma,
  resetShop,
} from "./helpers/db"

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

  it("รหัสนำหน้า SKU ผิดรูปแบบถูกปฏิเสธ แต่ว่างหรือซ้ำกันได้", async () => {
    const [first, second] = [await createSku(1, "A"), await createSku(1, "B")]
    const setPrefix = (id: string, skuPrefix: string | null) =>
      prisma.product.update({ where: { id }, data: { skuPrefix } })

    for (const value of ["", "ck", "CK_STR", "-CK", "CK-", "CK--STR", "เค้ก", "A".repeat(21)]) {
      expect(await errorOf(setPrefix(first.productId, value)), value).toEqual({
        status: 400,
        message: "รหัสนำหน้า SKU ใช้ได้เฉพาะ A–Z 0–9 และ - คั่นกลาง ไม่เกิน 20 ตัว",
      })
    }
    for (const value of [null, "CK-STR", "A".repeat(20)]) {
      await setPrefix(first.productId, value)
      await setPrefix(second.productId, value)
    }
  })

  it("path ของรูปผิดรูปแบบถูกปฏิเสธ", async () => {
    const { productId } = await createSku(1)
    const data = image(productId, { path: `avatars/${randomUUID()}.webp` })
    expect(await errorOf(prisma.productImage.create({ data }))).toEqual({
      status: 400,
      message: "รูปไม่ถูกต้อง",
    })
  })

  it.each([
    [{ slug: "Cake" }, "slug ไม่ถูกต้อง"],
    [{ slug: "เค้ก" }, "slug ไม่ถูกต้อง"],
    [{ slug: "" }, "slug ไม่ถูกต้อง"],
    [{ slug: "fruit--cake" }, "slug ไม่ถูกต้อง"],
    [{ slug: "cake-" }, "slug ไม่ถูกต้อง"],
    [{ slug: "cake\n" }, "slug ไม่ถูกต้อง"],
    [{ imagePath: "" }, "รูปไม่ถูกต้อง"],
    [{ imagePath: imagePath() }, "รูปไม่ถูกต้อง"],
    [{ imagePath: "product-categories/cake.webp" }, "รูปไม่ถูกต้อง"],
    [{ imagePath: categoryImagePath().replace(".webp", ".png") }, "รูปไม่ถูกต้อง"],
    [{ imagePath: `/${categoryImagePath()}` }, "รูปไม่ถูกต้อง"],
  ])("หมวดหมู่ %j ถูกปฏิเสธ", async (data, message) => {
    const { id } = await createCategory()
    expect(await errorOf(prisma.productCategory.update({ where: { id }, data }))).toEqual({
      status: 400,
      message,
    })
  })

  it("หมวดหมู่เป็นหมวดหลักของตัวเองไม่ได้", async () => {
    const { id } = await createCategory()
    const data = { parentId: id }
    expect(await errorOf(prisma.productCategory.update({ where: { id }, data }))).toEqual({
      status: 400,
      message: "หมวดหลักต้องไม่ใช่ตัวเอง",
    })
  })

  it.each([
    [{ color: "red" }, "รหัสสีไม่ถูกต้อง"],
    [{ color: "" }, "รหัสสีไม่ถูกต้อง"],
    [{ color: "#FFF" }, "รหัสสีไม่ถูกต้อง"],
    [{ color: "#GGGGGG" }, "รหัสสีไม่ถูกต้อง"],
    [{ color: "#ECEBE7FF" }, "รหัสสีไม่ถูกต้อง"],
    [{ description: "ก".repeat(121) }, "คำอธิบายต้องไม่เกิน 120 ตัวอักษร"],
  ])("แท็ก %j ถูกปฏิเสธ", async (data, message) => {
    expect(await errorOf(prisma.productTag.create({ data: { name: "ก", ...data } }))).toEqual({
      status: 400,
      message,
    })
  })

  it.each(["", "size", "SI ZE", "SI-ZE", "ขนาด", "SIZE\n", "A".repeat(21)])(
    "รหัสคุณลักษณะ %j ถูกปฏิเสธ",
    async (code) => {
      const data = { name: "ขนาด", code }
      expect(await errorOf(prisma.variantAttribute.create({ data }))).toEqual({
        status: 400,
        message: "รหัสคุณลักษณะใช้ได้เฉพาะ A–Z 0–9 และ _ ไม่เกิน 20 ตัว",
      })
    },
  )

  it.each(["", "2lb", "2 LB", "2_LB", "ปอนด์", "2LB\n", "A".repeat(11)])(
    "รหัสตัวเลือก %j ถูกปฏิเสธ",
    async (code) => {
      const { id: attributeId } = await prisma.variantAttribute.create({ data: { name: "ขนาด" } })
      const data = { name: "2 ปอนด์", code, attributeId }
      expect(await errorOf(prisma.variantOption.create({ data }))).toEqual({
        status: 400,
        message: "รหัสตัวเลือกใช้ได้เฉพาะ A–Z และ 0–9 ไม่เกิน 10 ตัว",
      })
    },
  )

  it("ค่าที่ถูกกฎและยาวพอดีบันทึกได้", async () => {
    await prisma.productCategory.create({
      data: { name: "เค้ก", slug: "fruit-cake-2", imagePath: categoryImagePath() },
    })
    await prisma.productTag.createMany({
      data: [
        { name: "ก", color: "#F9DDE4", description: "ก".repeat(120) },
        { name: "ข", color: "#f9dde4", description: "" },
      ],
    })
    await prisma.variantAttribute.create({
      data: {
        name: "ขนาด",
        code: "SIZE_2".padEnd(20, "X"),
        options: { create: { name: "2 ปอนด์", code: "2LB".padEnd(10, "X") } },
      },
    })
  })
})

describe("ค่าเริ่มต้น", () => {
  it("INSERT ที่ไม่ส่งคอลัมน์ใหม่ได้ค่าเริ่มต้นจากฐานข้อมูล", async () => {
    // Prisma ใส่ค่าเริ่มต้นให้เอง จึงต้องใช้ SQL ตรงเพื่อตรวจค่าของฐานข้อมูล
    await prisma.$executeRaw`
      INSERT INTO product_category (id, name, updated_at) VALUES (${randomUUID()}::uuid, 'ก', now())
    `
    await prisma.$executeRaw`
      INSERT INTO product_tag (id, name, updated_at) VALUES (${randomUUID()}::uuid, 'ก', now())
    `

    expect(await prisma.productCategory.findFirstOrThrow()).toMatchObject({
      slug: null,
      imagePath: null,
      parentId: null,
      sortOrder: 0,
    })
    expect(await prisma.productTag.findFirstOrThrow()).toMatchObject({
      color: "#ECEBE7",
      description: null,
    })
  })

  it("สีแท็กเป็น NULL ไม่ได้", async () => {
    const { id } = await prisma.productTag.create({ data: { name: "ก" } })
    await expect(
      prisma.$executeRaw`UPDATE product_tag SET color = NULL WHERE id = ${id}::uuid`,
    ).rejects.toThrow()
    expect((await prisma.productTag.findFirstOrThrow()).color).toBe("#ECEBE7")
  })
})

describe("migration add_master_data_columns", () => {
  it("เรียงหมวดเดิมจากเก่าไปใหม่ เวลาเท่ากันเรียงตาม id และไม่แก้ updated_at", async () => {
    const sql = readFileSync(
      new URL(
        "../prisma/migrations/20261229090000_add_master_data_columns/migration.sql",
        import.meta.url,
      ),
      "utf8",
    )
    const backfill = sql.match(/^UPDATE "product_category"[^;]+;/m)?.[0]
    if (!backfill) throw new Error("ไม่พบคำสั่งตั้งลำดับหมวดหมู่ในไฟล์ migration")

    const [lowId, highId] = [randomUUID(), randomUUID()].sort()
    const [oldest, middle, newest] = ["2026-01-01", "2026-02-01", "2026-03-01"].map(
      (day) => new Date(day),
    )
    const updatedAt = new Date("2026-04-01")
    await prisma.productCategory.createMany({
      data: [
        { name: "ใหม่สุด", createdAt: newest, updatedAt },
        { id: highId, name: "กลาง id มาก", createdAt: middle, updatedAt },
        { id: lowId, name: "กลาง id น้อย", createdAt: middle, updatedAt },
        { name: "เก่าสุด", createdAt: oldest, updatedAt },
      ],
    })

    await prisma.$executeRawUnsafe(backfill)

    const rows = await prisma.productCategory.findMany({
      orderBy: { sortOrder: "asc" },
      select: { name: true, sortOrder: true, updatedAt: true },
    })
    expect(rows).toEqual([
      { name: "เก่าสุด", sortOrder: 1, updatedAt },
      { name: "กลาง id น้อย", sortOrder: 2, updatedAt },
      { name: "กลาง id มาก", sortOrder: 3, updatedAt },
      { name: "ใหม่สุด", sortOrder: 4, updatedAt },
    ])
  })
})

describe("migration add_product_sku_columns", () => {
  it("เรียง SKU เดิมจาก 0 ในแต่ละสินค้าตามรหัส SKU", async () => {
    const sql = readFileSync(
      new URL(
        "../prisma/migrations/20261229120000_add_product_sku_columns/migration.sql",
        import.meta.url,
      ),
      "utf8",
    )
    const backfill = sql.match(/^UPDATE "product_sku"[^;]+;/m)?.[0]
    if (!backfill) throw new Error("ไม่พบคำสั่งตั้งลำดับ SKU ในไฟล์ migration")

    const { productId } = await createSku(1, "A3")
    await prisma.productSku.createMany({
      data: ["A1", "A2"].map((sku) => ({ productId, sku, price: "1.00" })),
    })
    await createSku(1, "B1")

    await prisma.$executeRawUnsafe(backfill)

    const rows = await prisma.productSku.findMany({
      orderBy: { sku: "asc" },
      select: { sku: true, sortOrder: true, deletedAt: true },
    })
    expect(rows).toEqual([
      { sku: "A1", sortOrder: 0, deletedAt: null },
      { sku: "A2", sortOrder: 1, deletedAt: null },
      { sku: "A3", sortOrder: 2, deletedAt: null },
      { sku: "B1", sortOrder: 0, deletedAt: null },
    ])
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

  it("slug หมวดหมู่ซ้ำถูกปฏิเสธ แต่ว่างหลายรายการได้", async () => {
    await prisma.productCategory.create({ data: { name: "ก", slug: "cake" } })
    const data = { name: "ข", slug: "cake" }
    expect(await errorOf(prisma.productCategory.create({ data }))).toEqual({
      status: 409,
      message: "slug นี้ถูกใช้แล้ว",
    })
    await createCategory("ค")
    await createCategory("ง")
  })

  it("รหัสคุณลักษณะซ้ำถูกปฏิเสธ แต่ว่างหลายรายการได้", async () => {
    const create = (name: string, code?: string) =>
      prisma.variantAttribute.create({ data: { name, code } })

    await create("ก", "SIZE")
    expect(await errorOf(create("ข", "SIZE"))).toEqual({
      status: 409,
      message: "รหัสนี้ถูกใช้แล้ว",
    })
    await create("ค")
    await create("ง")
  })

  it("รหัสตัวเลือกซ้ำได้เฉพาะคนละคุณลักษณะ และว่างหลายรายการได้", async () => {
    const [a, b] = await Promise.all(
      ["ก", "ข"].map((name) => prisma.variantAttribute.create({ data: { name } })),
    )
    const create = (name: string, attributeId: string, code?: string) =>
      prisma.variantOption.create({ data: { name, attributeId, code } })

    await create("1", a.id, "2LB")
    await create("1", b.id, "2LB")
    expect(await errorOf(create("2", a.id, "2LB"))).toEqual({
      status: 409,
      message: "รหัสนี้ถูกใช้แล้ว",
    })
    await create("3", a.id)
    await create("4", a.id)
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

  it("ลบหมวดหลักที่มีหมวดย่อยถูกปฏิเสธ ลบหมวดย่อยก่อนแล้วลบได้", async () => {
    const parent = await createCategory("เค้ก")
    const child = await prisma.productCategory.create({
      data: { name: "เค้กผลไม้", parentId: parent.id },
    })
    const remove = (id: string) => prisma.productCategory.delete({ where: { id } })

    expect(await errorOf(remove(parent.id))).toEqual({
      status: 409,
      message: "ต้องย้ายหรือลบหมวดย่อยก่อน",
    })
    expect(await prisma.productCategory.count()).toBe(2)
    await remove(child.id)
    await remove(parent.id)
  })

  it("หมวดหลักที่ไม่มีจริงถูกปฏิเสธ", async () => {
    const data = { name: "เค้กผลไม้", parentId: randomUUID() }
    await expect(prisma.productCategory.create({ data })).rejects.toMatchObject({ code: "P2003" })
  })

  it("อ้างถึงข้อมูลที่ไม่มีจริง ไม่ใช้ข้อความของการลบ", async () => {
    const { id: skuId } = await createSku(1)
    const data = { skuId, optionId: randomUUID() }
    expect(await errorOf(prisma.productSkuValue.create({ data }))).toBeUndefined()
  })
})

describe("deadlock", () => {
  type Lock = (tx: Prisma.TransactionClient, id: string) => Promise<unknown>

  it.each<[string, Lock]>([
    ["คำสั่งของ Prisma", (tx, id) => tx.productSku.update({ where: { id }, data: { stock: 2 } })],
    [
      "SQL ตรง",
      (tx, id) => tx.$executeRaw`UPDATE product_sku SET stock = 2 WHERE id = ${id}::uuid`,
    ],
  ])("%s ที่รอกันเป็นวงตอบ 409 ให้ลองใหม่", async (_label, lock) => {
    const [a, b] = [(await createSku(1, "A")).id, (await createSku(1, "B")).id]
    let ready = 0
    let release!: () => void
    const bothLocked = new Promise<void>((resolve) => (release = resolve))
    const run = (first: string, second: string) =>
      errorOf(
        prisma.$transaction(async (tx) => {
          await lock(tx, first)
          if (++ready === 2) release()
          await bothLocked
          await lock(tx, second)
        }),
      )

    const errors = await Promise.all([run(a, b), run(b, a)])
    expect(errors.filter(Boolean)).toEqual([
      { status: 409, message: "มีคนบันทึกข้อมูลที่เกี่ยวข้องพร้อมกัน กรุณาลองใหม่" },
    ])
  })
})
