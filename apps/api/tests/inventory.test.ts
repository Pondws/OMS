import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { createSku, login, prisma, resetShop } from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]
let userId: string

beforeAll(async () => {
  ;({ agent, userId } = await login())
})
beforeEach(resetShop)

const adjust = (body: Record<string, unknown>) =>
  agent.post("/api/v1/inventory/adjustments").send(body)

describe("POST /inventory/adjustments", () => {
  it.each([
    ["RESTOCK", 5, 15, 5, "RESTOCK"],
    ["DAMAGED", 4, 6, -4, "DAMAGED"],
    ["COUNT", 7, 7, -3, "COUNT_CORRECTION"],
  ])("%s ปรับสต็อกและบันทึกประวัติ", async (type, quantity, stock, delta, reason) => {
    const sku = await createSku(10)

    const res = await adjust({ skuId: sku.id, type, quantity, note: "ทดสอบ" })

    expect(res.status).toBe(201)
    expect(res.body.data).toMatchObject({ skuId: sku.id, stock, stockStatus: "IN_STOCK" })
    expect(await prisma.productSku.findUnique({ where: { id: sku.id } })).toMatchObject({ stock })
    expect(await prisma.stockMovement.findMany()).toMatchObject([
      { skuId: sku.id, delta, stockAfter: stock, reason, note: "ทดสอบ", createdById: userId },
    ])
  })

  it.each([
    ["ลดเกินที่มี", "DAMAGED", 11],
    ["นับได้เท่าเดิม", "COUNT", 10],
  ])("%sตอบ 409 และสต็อกไม่เปลี่ยน", async (_label, type, quantity) => {
    const sku = await createSku(10)

    const res = await adjust({ skuId: sku.id, type, quantity })

    expect(res.status).toBe(409)
    expect(res.body.message).toContain(type === "COUNT" ? "ตรงกับระบบอยู่แล้ว" : "สต็อกมีแค่ 10")
    expect((await prisma.productSku.findUnique({ where: { id: sku.id } }))?.stock).toBe(10)
    expect(await prisma.stockMovement.count()).toBe(0)
  })

  it("ปรับพร้อมกันหลายครั้งแล้วยอดไม่หาย", async () => {
    const sku = await createSku(0)
    const results = await Promise.all(
      Array.from({ length: 5 }, () => adjust({ skuId: sku.id, type: "RESTOCK", quantity: 1 })),
    )
    expect(results.map((r) => r.status)).toEqual([201, 201, 201, 201, 201])
    expect((await prisma.productSku.findUnique({ where: { id: sku.id } }))?.stock).toBe(5)
  })

  it("ไม่พบ SKU ตอบ 404", async () => {
    const res = await adjust({ skuId: randomUUID(), type: "RESTOCK", quantity: 1 })
    expect(res.status).toBe(404)
  })
})

describe("GET /inventory/counts", () => {
  const counts = async () => (await agent.get("/api/v1/inventory/counts").expect(200)).body.data

  it("ไม่มี SKU ได้ 0", async () => {
    expect(await counts()).toEqual({ low: 0, out: 0 })
  })

  it("นับ 0 เป็นหมด และ 1 ถึง 5 เป็นใกล้หมด เฉพาะที่เปิดขายและยังไม่ถูกลบ", async () => {
    for (const stock of [0, 1, 5, 6]) await createSku(stock, `STOCK-${stock}`)
    const closed = await createSku(0, "CLOSED")
    const closedProduct = await createSku(5, "CLOSED-PRODUCT")
    const deleted = await createSku(0, "DELETED")
    const deletedProduct = await createSku(5, "DELETED-PRODUCT")
    const deletedAt = new Date()
    await prisma.productSku.update({ where: { id: closed.id }, data: { status: "INACTIVE" } })
    await prisma.product.update({
      where: { id: closedProduct.productId },
      data: { status: "INACTIVE" },
    })
    await prisma.productSku.update({ where: { id: deleted.id }, data: { deletedAt } })
    await prisma.product.update({ where: { id: deletedProduct.productId }, data: { deletedAt } })

    expect(await counts()).toEqual({ low: 2, out: 1 })
  })

  it("เรียงที่เปิดขายก่อนแล้วสต็อกน้อยก่อน แถวแรก ๆ คือ SKU ที่นับพอดี", async () => {
    for (const [stock, sku] of [
      [9, "PLENTY"],
      [5, "LOW"],
      [0, "OUT"],
      [0, "CLOSED"],
    ] as const) {
      const { id } = await createSku(stock, sku)
      if (sku === "CLOSED") {
        await prisma.productSku.update({ where: { id }, data: { status: "INACTIVE" } })
      }
    }

    const { low, out } = await counts()
    const { data } = (
      await agent
        .get("/api/v1/inventory")
        .query({ sortBy: "status,stock", sortDir: "asc,asc" })
        .expect(200)
    ).body
    const skus = data.map(({ sku }: { sku: string }) => sku)
    expect(skus).toEqual(["OUT", "LOW", "PLENTY", "CLOSED"])
    expect(skus.slice(0, low + out)).toEqual(["OUT", "LOW"])
  })
})

describe("SKU ที่ลบแล้ว", () => {
  it("ไม่ขึ้นในสต็อก และดูหรือปรับสต็อกตอบ 404 โดยยอดไม่เปลี่ยน", async () => {
    const live = await createSku(1, "LIVE")
    const deleted = await createSku(5, "DELETED")
    await prisma.productSku.update({ where: { id: deleted.id }, data: { deletedAt: new Date() } })

    const list = await agent.get("/api/v1/inventory").expect(200)
    expect(list.body.data.map((s: { id: string }) => s.id)).toEqual([live.id])
    expect(list.body.meta.total).toBe(1)

    await agent.get(`/api/v1/inventory/${deleted.id}`).expect(404)
    const res = await adjust({ skuId: deleted.id, type: "RESTOCK", quantity: 1 })
    expect(res.status).toBe(404)
    expect((await prisma.productSku.findUnique({ where: { id: deleted.id } }))?.stock).toBe(5)
    expect(await prisma.stockMovement.count()).toBe(0)
  })
})

describe("GET /inventory", () => {
  it("เรียงสินค้าใหม่สุดก่อน แล้วตามรหัส SKU", async () => {
    const old = new Date("2026-01-01")
    const recent = new Date("2026-02-01")
    await createSku(1, "B", old)
    await createSku(1, "C", recent)
    await createSku(1, "A", old)

    const pages = await Promise.all(
      [1, 2, 3].map((page) => agent.get("/api/v1/inventory").query({ page, limit: 1 })),
    )
    expect(pages.map((p) => p.body.data[0].sku)).toEqual(["C", "A", "B"])
  })

  it.each([
    ["ACTIVE", "ACTIVE", "ACTIVE"],
    ["INACTIVE", "ACTIVE", "INACTIVE"],
    ["ACTIVE", "INACTIVE", "INACTIVE"],
  ] as const)("สินค้า %s และ SKU %s ได้สถานะขาย %s", async (product, status, expected) => {
    const sku = await createSku(1)
    await prisma.product.update({ where: { id: sku.productId }, data: { status: product } })
    await prisma.productSku.update({ where: { id: sku.id }, data: { status } })

    const list = await agent.get("/api/v1/inventory").expect(200)
    const detail = await agent.get(`/api/v1/inventory/${sku.id}`).expect(200)
    expect([list.body.data[0].status, detail.body.data.status]).toEqual([expected, expected])
  })

  it("ไม่พบ SKU ตอบ 404", async () => {
    await agent.get(`/api/v1/inventory/${randomUUID()}`).expect(404)
  })
})
