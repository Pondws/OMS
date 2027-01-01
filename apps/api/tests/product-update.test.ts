import { randomUUID } from "node:crypto"
import { Client } from "pg"
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import {
  createCategory,
  DEADLOCK_MESSAGE,
  imagePath,
  login,
  prisma,
  productBody,
  resetShop,
  ROUNDS_TIMEOUT,
  waitUntilBlocked,
} from "./helpers/db"

const PATH = "/api/v1/products"
const STALE_MESSAGE = "มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่"
const DELETED_REFERENCE_MESSAGE = "หมวดหมู่ แท็ก หรือตัวเลือกที่เลือกเพิ่งถูกลบ กรุณาเลือกใหม่"

type Sku = { id: string; sku: string; price: string; stock: number; optionIds: string[] }
type Image = { path: string; alt: string | null; sortOrder: number }
type Product = {
  id: string
  name: string
  slug: string
  skuPrefix: string | null
  description: string | null
  status: string
  updatedAt: string
  category: { id: string }
  tags: { id: string }[]
  attributes: { attributeId: string; showImage: boolean; options: { id: string }[] }[]
  skus: Sku[]
  images: Image[]
  imageGroups: { optionIds: string[]; images: Image[] }[]
}
type Body = Record<string, unknown>

let agent: Awaited<ReturnType<typeof login>>["agent"]
let userId: string

beforeAll(async () => {
  ;({ agent, userId } = await login())
})
beforeEach(resetShop)

const createAttribute = (name: string, options: string[]) =>
  prisma.variantAttribute.create({
    data: {
      name,
      code: `A${randomUUID().slice(0, 8).toUpperCase()}`,
      options: {
        create: options.map((option, i) => ({ name: option, code: `O${i + 1}`, sortOrder: i + 1 })),
      },
    },
    include: { options: { orderBy: { sortOrder: "asc" } } },
  })
type Attribute = Awaited<ReturnType<typeof createAttribute>>

const skuInput = (sku: string, optionIds: string[], overrides: Body = {}) => ({
  sku,
  price: "350.00",
  status: "ACTIVE",
  optionIds,
  ...overrides,
})
const image = (path: string, sortOrder: number) => ({ path, sortOrder })
const usage = ({ id, options }: Attribute, showImage = false) => ({
  attributeId: id,
  showImage,
  optionIds: options.map((option) => option.id),
})

const create = async (body: Body): Promise<Product> =>
  (await agent.post(PATH).send(body).expect(201)).body.data

/** สินค้าขนาด S และ M มีสต็อก 10 และ 5 */
const createSized = async (overrides: Body = {}) => {
  const category = await createCategory()
  const size = await createAttribute("ขนาด", ["S", "M", "L"])
  const [s, m, l] = size.options.map(({ id }) => id)
  const product = await create(
    productBody(category.id, {
      attributes: [{ attributeId: size.id, showImage: true, optionIds: [s, m] }],
      skus: [skuInput("S", [s], { initialStock: 10 }), skuInput("M", [m], { initialStock: 5 })],
      images: [image(imagePath(), 0), image(imagePath(), 1)],
      ...overrides,
    }),
  )
  return { category, size, s, m, l, product }
}

/** body ที่บันทึกกลับโดยไม่เปลี่ยนอะไร เหมือนฟอร์มที่เพิ่งโหลด */
const putBody = (product: Product, overrides: Body = {}) => {
  const toImages = (images: Image[]) =>
    images.map(({ path, alt, sortOrder }) => ({ path, alt, sortOrder }))
  const used = new Set(product.skus.flatMap(({ optionIds }) => optionIds))
  return {
    name: product.name,
    slug: product.slug,
    description: product.description,
    status: product.status,
    updatedAt: product.updatedAt,
    categoryId: product.category.id,
    tagIds: product.tags.map(({ id }) => id),
    attributes: product.attributes.map(({ attributeId, showImage, options }) => ({
      attributeId,
      showImage,
      optionIds: options.map(({ id }) => id).filter((id) => used.has(id)),
    })),
    skus: product.skus.map(({ sku, price, optionIds }) => skuInput(sku, optionIds, { price })),
    images: toImages(product.images),
    imageGroups: product.imageGroups.map(({ optionIds, images }) => ({
      optionIds,
      images: toImages(images),
    })),
    ...overrides,
  }
}
const put = (product: Product, overrides?: Body) =>
  agent.put(`${PATH}/${product.id}`).send(putBody(product, overrides))
const save = async (product: Product, overrides?: Body): Promise<Product> => {
  const res = await put(product, overrides)
  expect(res.status, JSON.stringify(res.body)).toBe(200)
  return res.body.data
}
const load = async (id: string): Promise<Product> =>
  (await agent.get(`${PATH}/${id}`).expect(200)).body.data

const adjust = (skuId: string, type: string, quantity: number) =>
  agent.post("/api/v1/inventory/adjustments").send({ skuId, type, quantity })

/** ทุกแถวของสินค้ารวมที่ลบแล้ว ใช้ตรวจว่าไม่มีอะไรถูกบันทึก */
const snapshot = () =>
  prisma.product.findMany({
    orderBy: { id: "asc" },
    include: {
      tags: true,
      attributes: { orderBy: { id: "asc" } },
      images: { orderBy: { id: "asc" } },
      imageGroups: { orderBy: { id: "asc" }, include: { values: true } },
      skus: { orderBy: { id: "asc" }, include: { values: true, stockMovements: true } },
    },
  })
const movementsOf = (skuId: string) =>
  prisma.stockMovement.findMany({
    where: { skuId },
    orderBy: { createdAt: "asc" },
    select: { reason: true, delta: true, stockAfter: true, createdById: true },
  })

const expectRejected = async (
  request: PromiseLike<{ status: number; body: { message: string; code?: string } }>,
  status: number,
  message: string,
  code?: string,
) => {
  const res = await request
  expect([res.status, res.body.message, res.body.code]).toEqual([status, message, code])
}

describe("GET /products/:id", () => {
  it("ตอบเหมือน POST และคุณลักษณะมีชื่อ สถานะ กับทุกตัวเลือกตามลำดับ", async () => {
    const { product, size } = await createSized()

    const detail = await load(product.id)
    expect(detail).toEqual(product)
    expect(detail.attributes).toEqual([
      {
        attributeId: size.id,
        name: "ขนาด",
        status: "ACTIVE",
        showImage: true,
        options: size.options.map(({ id, name, code, colorHex }) => ({ id, name, code, colorHex })),
      },
    ])
  })

  it("ไม่ส่ง SKU ที่ลบแล้ว สินค้าที่ลบแล้วหรือไม่มีตอบ 404", async () => {
    const { product } = await createSized()
    const deletedAt = new Date()
    await prisma.productSku.update({ where: { sku: "M" }, data: { deletedAt } })
    expect((await load(product.id)).skus.map(({ sku }) => sku)).toEqual(["S"])

    await prisma.product.update({ where: { id: product.id }, data: { deletedAt } })
    for (const id of [product.id, randomUUID()]) {
      await expectRejected(agent.get(`${PATH}/${id}`), 404, "ไม่พบสินค้านี้")
      await expectRejected(put({ ...product, id }), 404, "ไม่พบสินค้านี้")
    }
    await agent.get(`${PATH}/abc`).expect(400)
  })
})

describe("PUT /products/:id", () => {
  it("แก้ทุกช่องได้", async () => {
    const { product, s, m } = await createSized()
    const other = await createCategory("คุกกี้")
    const tag = await prisma.productTag.create({ data: { name: "ขายดี" } })

    const saved = await save(product, {
      name: "ชื่อใหม่",
      slug: "new-slug",
      skuPrefix: "ck-new",
      description: "รายละเอียด",
      status: "INACTIVE",
      categoryId: other.id.toUpperCase(),
      tagIds: [tag.id],
      skus: [
        skuInput("M2", [m], {
          price: "99.50",
          compareAtPrice: "120.00",
          weightGrams: 500,
          lengthCm: 10.5,
          status: "INACTIVE",
        }),
        skuInput("S", [s]),
      ],
    })

    expect(saved).toMatchObject({
      name: "ชื่อใหม่",
      slug: "new-slug",
      skuPrefix: "CK-NEW",
      description: "รายละเอียด",
      status: "INACTIVE",
      category: { id: other.id },
      tags: [{ id: tag.id }],
      skus: [
        {
          id: product.skus[1].id,
          sku: "M2",
          price: "99.5",
          compareAtPrice: "120",
          weightGrams: 500,
          lengthCm: "10.5",
          status: "INACTIVE",
          stock: 5,
        },
        { id: product.skus[0].id, sku: "S", stock: 10 },
      ],
    })
    expect(await load(product.id)).toEqual(saved)

    // ฟอร์มไม่มีช่องขนาดกล่อง ไม่ส่งมาจึงต้องไม่หาย ส่วน null คือล้างค่า
    const [medium, small] = saved.skus
    const kept = await save(saved, { tagIds: [] })
    expect(kept).toMatchObject({ tags: [], skus: [{ id: medium.id, lengthCm: "10.5" }, {}] })
    const cleared = await save(kept, {
      skus: [skuInput("M2", [m], { lengthCm: null }), skuInput("S", [s])],
    })
    expect(cleared.skus).toMatchObject([
      { id: medium.id, lengthCm: null, weightGrams: null },
      { id: small.id },
    ])
  })

  it("แก้ราคา id สต็อก และประวัติเดิมอยู่ครบ แม้ส่ง initialStock มา", async () => {
    const { product } = await createSized()
    const before = await snapshot()

    const saved = await save(product, {
      skus: product.skus.map(({ sku, optionIds }) =>
        skuInput(sku, optionIds, { price: "400.00", initialStock: 999 }),
      ),
    })

    expect(saved.skus).toEqual(product.skus.map((sku) => ({ ...sku, price: "400" })))
    const after = await snapshot()
    expect(after[0].skus.map(({ stockMovements }) => stockMovements)).toEqual(
      before[0].skus.map(({ stockMovements }) => stockMovements),
    )
  })

  it("เพิ่ม ลบ แล้วเพิ่มกลับ ได้แถวเดิมพร้อมประวัติ", async () => {
    const { product, size, s, m, l } = await createSized()
    const [small, medium] = product.skus

    const replaced = await save(product, {
      attributes: [{ attributeId: size.id, showImage: true, optionIds: [s, l] }],
      skus: [skuInput("S", [s]), skuInput("L", [l], { initialStock: 3 })],
    })
    expect(replaced.skus.map(({ sku, stock }) => [sku, stock])).toEqual([
      ["S", 10],
      ["L", 3],
    ])
    expect(replaced.skus[0].id).toBe(small.id)
    expect(await movementsOf(replaced.skus[1].id)).toEqual([
      { reason: "INITIAL", delta: 3, stockAfter: 3, createdById: userId },
    ])
    const removed = await prisma.productSku.findUniqueOrThrow({ where: { id: medium.id } })
    expect(removed).toMatchObject({ sku: "M", stock: 5, deletedAt: expect.any(Date) })
    expect(await movementsOf(medium.id)).toHaveLength(1)

    const all = { attributes: [{ ...usage(size), showImage: true }] }
    const restored = await save(replaced, {
      ...all,
      skus: [skuInput("S", [s]), skuInput("M-NEW", [m], { initialStock: 8 }), skuInput("L", [l])],
    })
    expect(restored.skus[1]).toMatchObject({ id: medium.id, sku: "M-NEW", stock: 8 })
    expect(await movementsOf(medium.id)).toEqual([
      { reason: "INITIAL", delta: 5, stockAfter: 5, createdById: userId },
      { reason: "COUNT_CORRECTION", delta: 3, stockAfter: 8, createdById: userId },
    ])
  })

  it("นำ SKU กลับมาด้วยสต็อกเท่าเดิม หรือสร้างใหม่ด้วยสต็อก 0 ไม่บันทึกประวัติ", async () => {
    const { product, size, s, m, l } = await createSized()
    const removed = await save(product, { skus: [skuInput("S", [s])] })
    const restored = await save(removed, {
      attributes: [usage(size)],
      skus: [
        skuInput("S", [s]),
        skuInput("M", [m], { initialStock: 5 }),
        skuInput("L", [l], { initialStock: 0 }),
      ],
    })

    expect(await movementsOf(product.skus[1].id)).toHaveLength(1)
    expect(await movementsOf(restored.skus[2].id)).toHaveLength(0)
  })

  it("SKU ใหม่หรือที่นำกลับมาไม่ส่ง initialStock ตอบ 400 และไม่มีอะไรถูกบันทึก", async () => {
    const { product, size, s, m, l } = await createSized()
    const removed = await save(product, { skus: [skuInput("S", [s])] })
    const before = await snapshot()

    for (const id of [m, l]) {
      const res = await put(removed, {
        name: "ใหม่",
        attributes: [usage(size)],
        skus: [skuInput("S", [s]), skuInput("NEW", [id])],
      })
      expect(res.status).toBe(400)
      expect(res.body.errors[0].field).toBe("skus.1.initialStock")
    }
    expect(await snapshot()).toEqual(before)
  })

  it("ปรับสต็อกระหว่างที่ฟอร์มเปิดค้าง บันทึกแล้วสต็อกเป็นค่าที่ปรับล่าสุด", async () => {
    const { product } = await createSized()
    await adjust(product.skus[0].id, "RESTOCK", 7).expect(201)
    expect((await save(product)).skus[0].stock).toBe(17)
  })

  it("สลับรหัส SKU ได้ รวมถึงต่างแค่ตัวพิมพ์ และใช้รหัสเดิมของแถวที่นำกลับมาได้", async () => {
    const { product, size, s, m, l } = await createSized()
    const swapped = await save(product, { skus: [skuInput("M", [s]), skuInput("s", [m])] })
    expect(swapped.skus.map(({ id, sku }) => [id, sku])).toEqual([
      [product.skus[0].id, "M"],
      [product.skus[1].id, "s"],
    ])

    const removed = await save(swapped, { skus: [skuInput("M", [s])] })
    const moved = await save(removed, {
      attributes: [usage(size)],
      skus: [
        skuInput("M", [s]),
        skuInput("M-2", [m], { initialStock: 5 }),
        skuInput("S", [l], { initialStock: 0 }),
      ],
    })
    expect(moved.skus.map(({ sku }) => sku)).toEqual(["M", "M-2", "S"])
  })

  it("สลับลำดับรูป และย้ายรูปหลักไปเป็นรูปของกลุ่มแล้วย้ายกลับ", async () => {
    const { product, s } = await createSized()
    const [first, second] = product.images.map(({ path }) => path)

    const swapped = await save(product, {
      images: [{ ...image(first, 1), alt: "รูปแรก" }, image(second, 0)],
    })
    expect(swapped.images.map(({ path, alt }) => [path, alt])).toEqual([
      [second, null],
      [first, "รูปแรก"],
    ])

    const grouped = await save(swapped, {
      images: [image(second, 0)],
      imageGroups: [{ optionIds: [s], images: [image(first, 0)] }],
    })
    expect(grouped.images.map(({ path }) => path)).toEqual([second])
    expect(grouped.imageGroups).toMatchObject([{ optionIds: [s], images: [{ path: first }] }])

    const back = await save(grouped, {
      images: [image(first, 0), image(second, 1)],
      imageGroups: [],
    })
    expect(back.images.map(({ path }) => path)).toEqual([first, second])
    expect(back.imageGroups).toEqual([])
    expect(await prisma.productImageGroup.count()).toBe(0)
  })

  it("รูปที่ใช้กับสินค้าอื่นตอบ 409", async () => {
    const { product, category } = await createSized()
    const path = imagePath()
    await create(
      productBody(category.id, {
        slug: "other",
        skus: [skuInput("OTHER", [], { initialStock: 0 })],
        images: [image(path, 0)],
      }),
    )
    const before = await snapshot()
    await expectRejected(
      put(product, { images: [image(path, 0)] }),
      409,
      "มีรูปที่ถูกใช้กับสินค้าอื่นแล้ว กรุณาอัปโหลดใหม่",
    )
    expect(await snapshot()).toEqual(before)
  })

  it("เพิ่มคุณลักษณะให้สินค้าที่ไม่มีตัวเลือก แล้วเอาออกได้ SKU เดิม", async () => {
    const category = await createCategory()
    const size = await createAttribute("ขนาด", ["S", "M"])
    const [s, m] = size.options.map(({ id }) => id)
    const product = await create(productBody(category.id))
    const [plain] = product.skus

    const sized = await save(product, {
      attributes: [usage(size)],
      skus: [skuInput("S", [s], { initialStock: 1 }), skuInput("M", [m], { initialStock: 0 })],
    })
    expect(sized.attributes).toMatchObject([{ attributeId: size.id }])
    expect(sized.skus.map(({ id }) => id)).not.toContain(plain.id)

    const single = await save(sized, {
      attributes: [],
      skus: [skuInput(plain.sku, [], { initialStock: 10 })],
    })
    expect(single.attributes).toEqual([])
    expect(single.skus).toMatchObject([{ id: plain.id, sku: plain.sku, stock: 10 }])
    expect(await prisma.productSku.count()).toBe(3)
  })

  it("เปลี่ยนลำดับและจำนวนคุณลักษณะ ราคาและสต็อกของชุดเดิมที่ลบไม่เปลี่ยน", async () => {
    const { product, size, s } = await createSized()
    const flavor = await createAttribute("รส", ["วานิลลา"])
    const [v] = flavor.options.map(({ id }) => id)
    const saved = await save(product, {
      attributes: [usage(flavor), { attributeId: size.id, optionIds: [s] }],
      skus: [skuInput("S-V", [s, v], { initialStock: 2 })],
    })
    expect(saved.attributes.map(({ attributeId }) => attributeId)).toEqual([flavor.id, size.id])
    expect(saved.skus).toHaveLength(1)
    // ลำดับของ optionIds ไม่มีผลกับการจับคู่
    const again = await save(saved, { skus: [skuInput("S-V", [v, s])] })
    expect(again.skus).toMatchObject([{ id: saved.skus[0].id, stock: 2 }])
  })

  it("ของที่ถูกปิดใช้งาน: ของเดิมบันทึกได้ ของที่เพิ่มใหม่ตอบ 400", async () => {
    const tags = await prisma.productTag.createManyAndReturn({
      data: [{ name: "เดิม" }, { name: "ใหม่" }],
    })
    const [oldTag, newTag] = ["เดิม", "ใหม่"].map((name) => tags.find((t) => t.name === name)!.id)
    const { product, size, s, m, l } = await createSized({ tagIds: [oldTag] })
    const closed = await createCategory("ปิด")
    const flavor = await createAttribute("รส", ["วานิลลา"])
    const status = "INACTIVE"
    await prisma.productCategory.updateMany({ data: { status } })
    await prisma.productTag.updateMany({ data: { status } })
    await prisma.variantAttribute.updateMany({ data: { status } })

    const saved = await save(product, { name: "ชื่อใหม่" })
    expect(saved.attributes).toMatchObject([{ status }])
    const before = await snapshot()

    await expectRejected(put(saved, { categoryId: closed.id }), 400, "หมวดหมู่นี้ถูกปิดใช้งาน")
    await expectRejected(put(saved, { tagIds: [oldTag, newTag] }), 400, "มีแท็กที่ถูกปิดใช้งาน")
    const closedAttribute = "มีตัวเลือกสินค้าที่ไม่มีอยู่จริง หรือถูกปิดใช้งาน"
    const [v] = flavor.options.map(({ id }) => id)
    await expectRejected(
      put(saved, {
        attributes: [{ attributeId: size.id, optionIds: [s] }, usage(flavor)],
        skus: [skuInput("SV", [s, v], { initialStock: 0 })],
      }),
      400,
      closedAttribute,
    )
    await expectRejected(
      put(saved, {
        attributes: [usage(size)],
        skus: [skuInput("S", [s]), skuInput("M", [m]), skuInput("L", [l], { initialStock: 0 })],
      }),
      400,
      "เลือกตัวเลือกเพิ่มจากคุณลักษณะที่ถูกปิดใช้งานไม่ได้",
    )
    expect(await snapshot()).toEqual(before)
  })

  it("หมวดหลักถูกปิด สินค้าในหมวดย่อยเดิมยังบันทึกได้", async () => {
    const { product, category } = await createSized()
    const parent = await prisma.productCategory.create({
      data: { name: "หลัก", status: "INACTIVE" },
    })
    await prisma.productCategory.update({
      where: { id: category.id },
      data: { parentId: parent.id },
    })
    await save(product)
  })

  it.each([
    ["ไม่ส่งมาใช้ค่าเดิม", undefined, "CK"],
    ["null ล้างค่า", null, null],
    ["ค่าว่างล้างค่า", " ", null],
    ["ค่าใหม่แปลงเป็นตัวพิมพ์ใหญ่", " ck-str ", "CK-STR"],
  ])("รหัสนำหน้า SKU: %s และรหัส SKU เดิมไม่เปลี่ยน", async (_label, skuPrefix, expected) => {
    const { product } = await createSized({ skuPrefix: "CK" })
    const saved = await save(product, { skuPrefix })
    expect(saved.skuPrefix).toBe(expected)
    expect(await load(product.id)).toEqual(saved)
    expect(saved.skus.map(({ id, sku }) => [id, sku])).toEqual(
      product.skus.map(({ id, sku }) => [id, sku]),
    )
  })

  it("updatedAt เก่าตอบ 409 และเปลี่ยนทุกครั้งแม้แก้แค่ SKU หรือรูป", async () => {
    const { product } = await createSized()
    const ahead = new Date(Date.now() + 60_000)
    await prisma.product.update({ where: { id: product.id }, data: { updatedAt: ahead } })
    const loaded = await load(product.id)

    const skuOnly = await save(loaded, {
      skus: loaded.skus.map(({ sku, optionIds }) => skuInput(sku, optionIds, { price: "1.00" })),
    })
    expect(Date.parse(skuOnly.updatedAt)).toBeGreaterThan(ahead.getTime())
    const imageOnly = await save(skuOnly, { images: [image(loaded.images[1].path, 0)] })
    expect(Date.parse(imageOnly.updatedAt)).toBeGreaterThan(Date.parse(skuOnly.updatedAt))

    const before = await snapshot()
    await expectRejected(put(skuOnly, { name: "ทับ" }), 409, STALE_MESSAGE, "STALE")
    expect(await snapshot()).toEqual(before)
  })

  it("บันทึกพร้อมกันสำเร็จแค่คำขอเดียว", async () => {
    const { product } = await createSized()
    const results = await Promise.all([1, 2, 3].map((n) => put(product, { name: `ชื่อ ${n}` })))
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409, 409])
  })

  it.each([
    ["ไม่ส่ง updatedAt", { updatedAt: undefined }],
    // ถ้าใช้ค่าเริ่มต้น สินค้าที่ปิดขายอยู่จะถูกเปิดโดยไม่รู้ตัว
    ["ไม่ส่งสถานะ", { status: undefined }],
    ["ไม่มี SKU", { skus: [] }],
    ["รหัสนำหน้า SKU ผิดรูปแบบ", { skuPrefix: "CK-" }],
    ["ช่องที่ไม่รู้จัก", { unknown: "x" }],
  ])("%s ตอบ 400", async (_label, overrides) => {
    const { product } = await createSized()
    await put(product, overrides).expect(400)
  })
})

describe("รหัส SKU และ slug ซ้ำ", () => {
  it("ซ้ำกับของที่ยังอยู่ ตอบ 409 และไม่มีอะไรถูกบันทึก", async () => {
    const { product, category, s, m } = await createSized()
    await create(
      productBody(category.id, {
        slug: "other",
        skus: [skuInput("OTHER", [], { initialStock: 1 })],
      }),
    )
    const before = await snapshot()

    const skus = [skuInput("other", [s]), skuInput("M", [m])]
    await expectRejected(put(product, { name: "ใหม่", skus }), 409, "รหัส SKU นี้ถูกใช้แล้ว")
    await expectRejected(put(product, { slug: "other" }), 409, "slug นี้ถูกใช้แล้ว")
    expect(await snapshot()).toEqual(before)
  })

  it("ซ้ำกับของที่ลบแล้ว ตอบ 409 ที่บอกว่าลบไปแล้ว ทั้ง POST และ PUT", async () => {
    const { product, category, s, m } = await createSized()
    const gone = await create(
      productBody(category.id, { slug: "gone", skus: [skuInput("GONE", [], { initialStock: 1 })] }),
    )
    await prisma.product.update({ where: { id: gone.id }, data: { deletedAt: new Date() } })
    const removed = await save(product, { skus: [skuInput("S", [s])] })
    const before = await snapshot()

    const skuMessage = "รหัส SKU นี้เคยใช้กับสินค้าที่ลบไปแล้ว"
    const slugMessage = "slug นี้เคยใช้กับสินค้าที่ลบไปแล้ว"
    // SKU ของสินค้าที่ลบแล้ว, SKU ที่ลบไปก่อนหน้า และ SKU ที่กำลังลบในคำขอเดียวกัน
    for (const [optionId, sku] of [
      [s, "gone"],
      [s, "M"],
      [m, "S"],
    ]) {
      await expectRejected(
        put(removed, {
          attributes: [{ attributeId: product.attributes[0].attributeId, optionIds: [optionId] }],
          skus: [skuInput(sku, [optionId], { initialStock: 5 })],
        }),
        409,
        skuMessage,
      )
    }
    await expectRejected(put(removed, { slug: "gone" }), 409, slugMessage)

    const body = (slug: string, sku: string) =>
      productBody(category.id, {
        slug,
        skus: [skuInput(sku, [], { initialStock: 1 })],
        images: [image(imagePath(), 0)],
      })
    for (const sku of ["GONE", "m"]) {
      await expectRejected(agent.post(PATH).send(body("new", sku)), 409, skuMessage)
    }
    await expectRejected(agent.post(PATH).send(body("gone", "NEW")), 409, slugMessage)
    expect(await snapshot()).toEqual(before)
  })
})

describe("คำขอพร้อมกัน", { timeout: ROUNDS_TIMEOUT }, () => {
  it("ลบหมวดแบบย้ายสินค้าพร้อมกับแก้สินค้า ไม่ล็อกค้างกัน และสินค้าไปอยู่ปลายทาง", async () => {
    const { product, category } = await createSized()
    let loaded = product
    let from = category.id
    for (let round = 0; round < 8; round++) {
      const to = (await createCategory(`ใหม่ ${round}`)).id
      const [removed, saved] = await Promise.all([
        agent.delete(`/api/v1/product-categories/${from}`).query({ moveTo: to }),
        put(loaded, { name: `ชื่อ ${round}` }),
      ])
      expect(removed.status).toBe(204)
      expect(saved.status).toBeOneOf([200, 409])
      expect(saved.body.message).not.toBe(DEADLOCK_MESSAGE)
      loaded = await load(product.id)
      expect(loaded.category.id).toBe(to)
      from = to
    }
  })

  it("รอหมวดก่อนล็อกสินค้า ลำดับเดียวกับการลบหมวด", async () => {
    const { product, category } = await createSized()
    const { pending } = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM product_category WHERE id = ${category.id}::uuid FOR UPDATE`
      const pending = put(product).then((res) => res)
      await waitUntilBlocked()
      await tx.$queryRaw`SELECT id FROM product FOR UPDATE NOWAIT`
      return { pending }
    })
    expect((await pending).status).toBe(200)
  })

  it("รอการปรับสต็อกที่ทำอยู่ แล้วไม่ทับสต็อกใหม่", async () => {
    const { product, s } = await createSized()
    const [small] = product.skus
    const { pending } = await prisma.$transaction(async (tx) => {
      await tx.productSku.update({ where: { id: small.id }, data: { stock: 42 } })
      const pending = put(product, { skus: [skuInput("S", [s])] }).then((res) => res)
      await waitUntilBlocked()
      return { pending }
    })
    const res = await pending
    expect(res.status).toBe(200)
    expect(res.body.data.skus).toMatchObject([{ id: small.id, stock: 42 }])
  })

  it("ปรับสต็อกพร้อมกับลบ SKU สต็อกตรงกับประวัติเสมอ", async () => {
    const { product, s, m } = await createSized()
    const medium = product.skus[1].id
    let loaded = product
    for (let round = 0; round < 8; round++) {
      const [adjusted, removed] = await Promise.all([
        adjust(medium, "RESTOCK", 1),
        put(loaded, { skus: [skuInput("S", [s])] }),
      ])
      expect(adjusted.status).toBeOneOf([201, 404])
      expect(removed.status).toBe(200)
      const { stock } = await prisma.productSku.findUniqueOrThrow({ where: { id: medium } })
      const movements = await movementsOf(medium)
      expect(movements.reduce((sum, { delta }) => sum + delta, 0)).toBe(stock)
      loaded = await save(removed.body.data, {
        attributes: [{ attributeId: product.attributes[0].attributeId, optionIds: [s, m] }],
        skus: [skuInput("S", [s]), skuInput("M", [m], { initialStock: stock })],
      })
    }
  })

  it.each(["POST", "PUT"])("%s ระหว่างที่ของที่เลือกกำลังถูกลบ ตอบ 409", async (method) => {
    const { product, category } = await createSized()
    const send = (overrides: Body) =>
      method === "PUT"
        ? put(product, overrides)
        : agent.post(PATH).send(
            productBody(category.id, {
              slug: "new",
              skus: [skuInput("NEW", [], { initialStock: 0 })],
              ...overrides,
            }),
          )
    const newCategory = await createCategory("ใหม่")
    const tag = await prisma.productTag.create({ data: { name: "ใหม่" } })
    const flavor = await createAttribute("รส", ["วานิลลา", "ส้ม"])
    const [v] = flavor.options.map(({ id }) => id)
    const flavored = {
      attributes: [{ attributeId: flavor.id, optionIds: [v] }],
      skus: [skuInput("V", [v], { initialStock: 1 })],
    }
    const before = await snapshot()

    for (const [overrides, remove] of [
      [
        { categoryId: newCategory.id },
        (tx) => tx.productCategory.delete({ where: { id: newCategory.id } }),
      ],
      [{ tagIds: [tag.id] }, (tx) => tx.productTag.delete({ where: { id: tag.id } })],
      [flavored, (tx) => tx.variantOption.delete({ where: { id: v } })],
      [
        { ...flavored, attributes: [usage(flavor)] },
        (tx) => tx.variantAttribute.delete({ where: { id: flavor.id } }),
      ],
    ] satisfies [
      Body,
      (
        tx: Pick<
          typeof prisma,
          "productCategory" | "productTag" | "variantOption" | "variantAttribute"
        >,
      ) => Promise<unknown>,
    ][]) {
      const { pending } = await prisma.$transaction(async (tx) => {
        await remove(tx)
        const pending = send(overrides).then((res) => res)
        await waitUntilBlocked()
        return { pending }
      })
      await expectRejected(pending, 409, DELETED_REFERENCE_MESSAGE)
    }
    expect(await snapshot()).toEqual(before)
  })

  it("แก้คุณลักษณะหรือลบแท็กที่สินค้าใช้ พร้อมกับแก้สินค้า ไม่มีคำขอไหนตอบ 500", async () => {
    const { product, size } = await createSized()
    let loaded = product
    for (let round = 0; round < 8; round++) {
      const tag = await prisma.productTag.create({ data: { name: `แท็ก ${round}` } })
      const attributePath = `/api/v1/variant-attributes/${size.id}`
      const attribute = (await agent.get(attributePath).expect(200)).body.data
      loaded = await save(loaded, { tagIds: [tag.id] })
      const [saved, edited, removed] = await Promise.all([
        put(loaded, { name: `ชื่อ ${round}` }),
        agent.put(attributePath).send({
          name: `ขนาด ${round}`,
          code: attribute.code,
          status: "ACTIVE",
          type: "TEXT",
          updatedAt: attribute.updatedAt,
          options: attribute.options.map(({ id, code }: { id: string; code: string }) => ({
            id,
            name: `${code} ${round}`,
            code,
            colorHex: null,
          })),
        }),
        agent.delete(`/api/v1/product-tags/${tag.id}`).query({ detach: true }),
      ])
      expect(saved.status).toBeOneOf([200, 400, 409])
      expect(saved.body.message).not.toBe(DEADLOCK_MESSAGE)
      expect(edited.status).toBe(200)
      expect(removed.status).toBeOneOf([200, 204])
      loaded = await load(product.id)
    }
  })

  it("สองสินค้าแย่งรหัส SKU สลับลำดับกัน ตอบ 409 ไม่ใช่ 500", async () => {
    const category = await createCategory()
    const size = await createAttribute("ขนาด", ["S", "M"])
    const ids = size.options.map(({ id }) => id)
    const createWith = (slug: string) =>
      create(
        productBody(category.id, {
          slug,
          attributes: [usage(size)],
          skus: ids.map((id, i) => skuInput(`${slug}-${i}`, [id], { initialStock: 0 })),
          images: [image(imagePath(), 0)],
        }),
      )
    let [a, b] = [await createWith("a"), await createWith("b")]
    for (let round = 0; round < 8; round++) {
      const codes = [`X${round}`, `Y${round}`]
      const withCodes = (list: string[]) => ({ skus: ids.map((id, i) => skuInput(list[i], [id])) })
      const results = await Promise.all([
        put(a, withCodes(codes)),
        put(b, withCodes([...codes].reverse())),
      ])
      expect(results.map(({ status }) => status).sort()).toEqual([200, 409])
      ;[a, b] = [await load(a.id), await load(b.id)]
    }
  })
})

it("แก้สินค้าที่มี 200 SKU ใช้คำสั่งไม่เพิ่มตามจำนวน SKU", async () => {
  const category = await createCategory()
  const names = (n: number) => Array.from({ length: n }, (_, i) => `ค่า ${i}`)
  const [first, second] = [
    await createAttribute("หนึ่ง", names(20)),
    await createAttribute("สอง", names(10)),
  ]
  const combos = first.options.flatMap((a) => second.options.map((b) => [a.id, b.id]))
  const skus = (prefix: string) =>
    combos.map((ids, i) => skuInput(`${prefix}-${i}`, ids, { initialStock: 1 }))
  const attributes = [usage(first), usage(second)]
  const product = await create(productBody(category.id, { attributes, skus: skus("A") }))

  const query = vi.spyOn(Client.prototype, "query")
  const saved = await save(product, { skus: skus("B").reverse() })
  const statements = query.mock.calls.length
  query.mockRestore()

  expect(statements).toBeGreaterThan(10)
  expect(statements).toBeLessThan(60)
  expect(saved.skus).toHaveLength(200)
  expect(saved.skus[0].sku).toBe("B-199")
  expect(await prisma.stockMovement.count()).toBe(200)
})

describe("DELETE /variant-attributes/:id", () => {
  it("เหลือแต่ SKU ที่ลบแล้วใช้ ตอบ 409", async () => {
    const { product, size } = await createSized()
    await save(product, {
      attributes: [],
      skus: [skuInput("PLAIN", [], { initialStock: 1 })],
      imageGroups: [],
    })
    expect(await prisma.productAttribute.count()).toBe(0)

    await expectRejected(
      agent.delete(`/api/v1/variant-attributes/${size.id}`),
      409,
      "ลบไม่ได้ เพราะยังมี SKU ที่ลบไปแล้วผูกกับคุณลักษณะนี้",
    )
    expect(await prisma.variantAttribute.count()).toBe(1)
  })
})
