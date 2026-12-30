import { randomUUID } from "node:crypto"
import request from "supertest"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { Prisma } from "../generated/prisma/client"
import app from "../src/app"
import { createSku, login, prisma, resetShop } from "./helpers/db"

const URL = "/api/v1/inventory/movements"

let agent: Awaited<ReturnType<typeof login>>["agent"]
let userId: string

beforeAll(async () => {
  ;({ agent, userId } = await login())
})
beforeEach(resetShop)

const addMovement = (skuId: string, data: Partial<Prisma.StockMovementUncheckedCreateInput> = {}) =>
  prisma.stockMovement.create({
    data: { skuId, delta: 1, stockAfter: 1, reason: "RESTOCK", ...data },
  })

const list = async (query: Record<string, unknown> = {}) =>
  (await agent.get(URL).query(query).expect(200)).body

const ids = (body: { data: { id: string }[] }) => body.data.map((row) => row.id)

describe("GET /inventory/movements", () => {
  it("ต้องล็อกอิน", async () => {
    await request(app).get(URL).expect(401)
  })

  it("ส่งครบทุกช่อง และชื่อตัวเลือกเรียงตามลำดับของสินค้า", async () => {
    const sku = await createSku(3)
    const addOption = async (attribute: string, option: string, sortOrder: number) => {
      const { id, options } = await prisma.variantAttribute.create({
        data: { name: attribute, options: { create: { name: option } } },
        include: { options: true },
      })
      await prisma.productAttribute.create({
        data: { productId: sku.productId, attributeId: id, sortOrder },
      })
      await prisma.productSkuValue.create({ data: { skuId: sku.id, optionId: options[0].id } })
    }
    await addOption("รส", "วานิลลา", 1)
    await addOption("ขนาด", "2 ปอนด์", 0)
    const movement = await addMovement(sku.id, {
      delta: -2,
      stockAfter: 3,
      reason: "DAMAGED",
      note: "ตกแตก",
      createdById: userId,
    })

    const body = await list()

    expect(body.data).toStrictEqual([
      {
        id: movement.id,
        createdAt: movement.createdAt.toISOString(),
        delta: -2,
        stockAfter: 3,
        reason: "DAMAGED",
        note: "ตกแตก",
        sku: { id: sku.id, code: "CHOC-1", isDeleted: false },
        product: { id: sku.productId, name: "CHOC-1" },
        variantLabel: "2 ปอนด์ / วานิลลา",
        createdBy: { id: userId, name: "ผู้ทดสอบ" },
        order: null,
      },
    ])
    expect(body.meta).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 })
    expect(body.filteredSku).toBeNull()
  })

  it("เรียงใหม่ไปเก่า เวลาเท่ากันใช้ id และแบ่งหน้าได้ไม่ซ้ำ", async () => {
    const sku = await createSku(1)
    const same = new Date("2026-02-01T00:00:00Z")
    const old = await addMovement(sku.id, { createdAt: new Date("2026-01-01T00:00:00Z") })
    const ties = await Promise.all(
      Array.from({ length: 3 }, () => addMovement(sku.id, { createdAt: same })),
    )
    const expected = [
      ...ties
        .map((m) => m.id)
        .sort()
        .reverse(),
      old.id,
    ]

    const pages = [await list({ page: 1, limit: 2 }), await list({ page: 2, limit: 2 })]

    expect(pages.flatMap(ids)).toEqual(expected)
    expect(pages[0].meta).toMatchObject({ total: 4, totalPages: 2 })
  })

  it("กรองตาม SKU และเหตุผลพร้อมกันได้", async () => {
    const [a, b] = [await createSku(1, "A"), await createSku(1, "B")]
    const target = await addMovement(a.id, { reason: "SALE" })
    const other = await addMovement(a.id, { reason: "RETURN" })
    const otherSku = await addMovement(b.id, { reason: "SALE" })

    expect(ids(await list({ skuId: a.id })).sort()).toEqual([target.id, other.id].sort())
    expect(ids(await list({ reason: "SALE" })).sort()).toEqual([target.id, otherSku.id].sort())
    expect(ids(await list({ skuId: a.id, reason: "SALE" }))).toEqual([target.id])
  })

  it("วันแรกและวันสุดท้ายนับทั้งวันตามเวลาไทย", async () => {
    const sku = await createSku(1)
    const at = (createdAt: string) => addMovement(sku.id, { createdAt: new Date(createdAt) })
    await at("2026-03-09T23:59:59.999+07:00")
    const first = await at("2026-03-10T00:00:00.000+07:00")
    const last = await at("2026-03-11T23:59:59.999+07:00")
    await at("2026-03-12T00:00:00.000+07:00")

    expect(ids(await list({ startDate: "2026-03-10", endDate: "2026-03-11" }))).toEqual([
      last.id,
      first.id,
    ])
    expect(ids(await list({ startDate: "2026-03-10", endDate: "2026-03-10" }))).toEqual([first.id])
  })

  it.each([
    ["วันเริ่มหลังวันสิ้นสุด", { startDate: "2026-03-11", endDate: "2026-03-10" }],
    ["มีแต่วันเริ่ม", { startDate: "2026-03-11" }],
    ["มีแต่วันสิ้นสุด", { endDate: "2026-03-11" }],
    // เวลาที่ติดมาจะทำให้วันไม่ชัดว่าเป็นของเขตเวลาไหน
    ["มีเวลาติดมา", { startDate: "2026-03-10T17:00:00.000Z", endDate: "2026-03-11T16:59:59.999Z" }],
    ["วันที่ไม่มีจริง", { startDate: "2026-02-30", endDate: "2026-03-01" }],
    ["ปีไกลเกินไป", { startDate: "0001-01-01", endDate: "9999-12-31" }],
    ["เหตุผลที่ไม่รู้จัก", { reason: "LOST" }],
    ["skuId ไม่ใช่ uuid", { skuId: "abc" }],
  ])("%s ตอบ 400", async (_label, query) => {
    await agent.get(URL).query(query).expect(400)
  })
})

describe("ของที่ลบแล้ว", () => {
  it("SKU และสินค้าที่ลบแล้วยังอยู่ในประวัติ และบอกว่าถูกลบ", async () => {
    const [live, deletedSku, deletedProduct] = [
      await createSku(1, "LIVE"),
      await createSku(1, "SKU-GONE"),
      await createSku(1, "PRODUCT-GONE"),
    ]
    for (const sku of [live, deletedSku, deletedProduct]) await addMovement(sku.id)
    const deletedAt = new Date()
    await prisma.productSku.update({ where: { id: deletedSku.id }, data: { deletedAt } })
    await prisma.product.update({ where: { id: deletedProduct.productId }, data: { deletedAt } })

    const { data } = await list()
    const isDeleted = Object.fromEntries(
      data.map(({ sku }: { sku: { code: string; isDeleted: boolean } }) => [
        sku.code,
        sku.isDeleted,
      ]),
    )
    expect(isDeleted).toEqual({ LIVE: false, "SKU-GONE": true, "PRODUCT-GONE": true })
  })
})

describe("filteredSku", () => {
  it("บอกว่ากรอง SKU ไหน แม้ถูกลบและไม่มีรายการในตัวกรอง", async () => {
    const sku = await createSku(1, "GONE")
    await prisma.productSku.update({ where: { id: sku.id }, data: { deletedAt: new Date() } })

    expect(await list({ skuId: sku.id, reason: "SALE" })).toMatchObject({
      data: [],
      filteredSku: {
        id: sku.id,
        code: "GONE",
        isDeleted: true,
        productName: "GONE",
        variantLabel: "",
      },
    })
  })

  it("SKU ที่ไม่มีอยู่ได้ null", async () => {
    expect(await list({ skuId: randomUUID() })).toMatchObject({ data: [], filteredSku: null })
  })
})

describe("ผู้ทำ", () => {
  it("ได้ null เมื่อระบบเป็นคนทำ หรือไม่มีผู้ใช้นั้นแล้ว", async () => {
    const sku = await createSku(1)
    await addMovement(sku.id, { createdById: null })
    await addMovement(sku.id, { createdById: randomUUID() })

    const { data } = await list()
    expect(data.map((row: { createdBy: unknown }) => row.createdBy)).toEqual([null, null])
  })
})

describe("รายการที่มาจากออเดอร์", () => {
  it("คนที่เห็นออเดอร์ได้เลขและ id ส่วนครัวไม่ได้ข้อมูลของออเดอร์เลย แม้ในหมายเหตุ", async () => {
    const sku = await createSku(1)
    const order = await prisma.order.create({
      data: {
        number: 987654,
        requestId: randomUUID(),
        channel: "STORE",
        fulfillment: "PICKUP",
        dueAt: new Date("2027-01-15T09:00:00Z"),
        itemsTotal: "100",
        total: "100",
        createdById: userId,
      },
    })
    const note = `ออเดอร์ #${order.number}`
    await addMovement(sku.id, { reason: "SALE", orderId: order.id, note })
    const getAs = async (role: "STAFF" | "KITCHEN", path: string) =>
      (await (await login(role)).agent.get(path).expect(200)).body

    const { data } = await getAs("STAFF", URL)
    expect(data).toMatchObject([{ note, order: { id: order.id, number: order.number } }])

    for (const path of [URL, `/api/v1/inventory/${sku.id}`]) {
      const body = JSON.stringify(await getAs("KITCHEN", path))
      expect(body).toContain("SALE")
      expect(body).not.toContain(order.id)
      expect(body).not.toContain(String(order.number))
    }
  })
})
