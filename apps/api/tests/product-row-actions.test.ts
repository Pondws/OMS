import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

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
const NO_ACTIVE_SKU = "ต้องเปิดขาย SKU อย่างน้อย 1 รายการก่อน"
const NOT_FOUND = "ไม่พบสินค้านี้"

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

const create = async (overrides: Record<string, unknown> = {}) => {
  const category = await createCategory()
  const body = productBody(category.id, overrides)
  const product = (await agent.post(PATH).send(body).expect(201)).body.data
  /** body ที่ฟอร์มซึ่งโหลดไว้ก่อนหน้าจะส่งกลับมา */
  const staleForm = {
    ...body,
    status: product.status,
    updatedAt: product.updatedAt,
    skus: [{ sku: "CHOC-1", price: "350.00", status: "ACTIVE" }],
  }
  return { category, product, url: `${PATH}/${product.id}`, staleForm }
}

const setStatus = (url: string, status: string) => agent.patch(`${url}/status`).send({ status })
const adjust = (skuId: string) =>
  agent.post("/api/v1/inventory/adjustments").send({ skuId, type: "RESTOCK", quantity: 1 })

describe("PATCH /products/:id/status", () => {
  it("เปลี่ยนเฉพาะสถานะกับ updatedAt และตอบเหมือน GET", async () => {
    const { product, url } = await create()

    const res = await setStatus(url, "INACTIVE").expect(200)

    const { updatedAt } = res.body.data
    expect(res.body.data).toEqual({ ...product, status: "INACTIVE", updatedAt })
    expect(Date.parse(updatedAt)).toBeGreaterThan(Date.parse(product.updatedAt))
    expect((await agent.get(url).expect(200)).body).toEqual(res.body)
    await setStatus(url, "ACTIVE").expect(200)
  })

  it("ฟอร์มที่เปิดค้างบันทึกทับไม่ได้ แม้นาฬิกาของเครื่องช้ากว่า", async () => {
    const { product, url, staleForm } = await create()
    const updatedAt = new Date("2099-01-01T00:00:00.000Z")
    await prisma.product.update({ where: { id: product.id }, data: { updatedAt } })

    await setStatus(url, "INACTIVE").expect(200)

    await agent
      .put(url)
      .send({ ...staleForm, updatedAt })
      .expect(409)
  })

  it("เปิดขายไม่ได้เมื่อทุก SKU ปิดขาย ไม่นับ SKU ที่ลบแล้ว แต่ปิดขายได้", async () => {
    const { product, url } = await create({
      status: "INACTIVE",
      skus: [{ sku: "OFF", price: "350.00", initialStock: 0, status: "INACTIVE" }],
    })
    await prisma.productSku.create({
      data: { productId: product.id, sku: "GONE", price: "1", deletedAt: new Date() },
    })

    const res = await setStatus(url, "ACTIVE").expect(409)

    expect(res.body.message).toBe(NO_ACTIVE_SKU)
    expect((await agent.get(url)).body.data).toEqual(product)
    await setStatus(url, "INACTIVE").expect(200)
  })

  it("รอการบันทึกที่กำลังปิด SKU ตัวสุดท้าย แล้วจึงเปิดขายไม่ได้", async () => {
    const { product, url } = await create({ status: "INACTIVE" })
    const { pending } = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM product WHERE id = ${product.id}::uuid FOR UPDATE`
      await tx.productSku.updateMany({ data: { status: "INACTIVE" } })
      const pending = setStatus(url, "ACTIVE").then((res) => res)
      await waitUntilBlocked()
      return { pending }
    })
    expect((await pending).status).toBe(409)
  })

  it("ค่าผิดตอบ 400 ไม่พบหรือลบแล้วตอบ 404", async () => {
    const { url } = await create()

    await setStatus(url, "DELETED").expect(400)
    await agent.patch(`${url}/status`).send({ status: "INACTIVE", name: "ข" }).expect(400)
    await setStatus(`${PATH}/abc`, "INACTIVE").expect(400)
    await agent.delete(url).expect(204)
    for (const missing of [url, `${PATH}/${randomUUID()}`]) {
      const res = await setStatus(missing, "INACTIVE").expect(404)
      expect(res.body.message).toBe(NOT_FOUND)
    }
  })
})

describe("DELETE /products/:id", () => {
  it("หายจากรายการ สต็อก และจำนวนสินค้าของหมวด แต่ SKU สต็อก ประวัติ และรูปยังอยู่", async () => {
    const { product, url } = await create()
    const before = await prisma.productSku.findMany({ include: { stockMovements: true } })
    expect(before[0].stockMovements).toHaveLength(1)

    await agent.delete(url).expect(204)

    await agent.get(url).expect(404)
    expect((await agent.get(PATH)).body).toMatchObject({ data: [], meta: { total: 0 } })
    expect((await agent.get("/api/v1/inventory")).body).toMatchObject({
      data: [],
      meta: { total: 0 },
    })
    const categories = await agent.get("/api/v1/product-categories").expect(200)
    expect(categories.body.data).toMatchObject([{ productCount: 0 }])

    expect(await prisma.productSku.findMany({ include: { stockMovements: true } })).toEqual(before)
    expect(await prisma.productImage.count()).toBe(1)
    const row = await prisma.product.findUniqueOrThrow({ where: { id: product.id } })
    expect(row.deletedAt).not.toBeNull()
    expect(row.updatedAt.getTime()).toBeGreaterThan(Date.parse(product.updatedAt))
  })

  it("ลบซ้ำหรือไม่พบตอบ 404 id ผิดตอบ 400 และฟอร์มที่เปิดค้างบันทึกได้ 404", async () => {
    const { url, staleForm } = await create()
    await agent.delete(url).expect(204)

    for (const missing of [url, `${PATH}/${randomUUID()}`]) {
      const res = await agent.delete(missing).expect(404)
      expect(res.body.message).toBe(NOT_FOUND)
    }
    await agent.delete(`${PATH}/abc`).expect(400)
    await agent.put(url).send(staleForm).expect(404)
  })

  it("ลบพร้อมกันสำเร็จแค่คำขอเดียว", async () => {
    const { url } = await create()
    const results = await Promise.all([1, 2, 3].map(() => agent.delete(url)))
    expect(results.map(({ status }) => status).sort()).toEqual([204, 404, 404])
  })

  it("slug และรหัส SKU ของสินค้าที่ลบแล้วใช้ซ้ำไม่ได้ และบอกว่าลบไปแล้ว", async () => {
    const { category, url } = await create()
    await agent.delete(url).expect(204)
    const images = [{ path: imagePath(), sortOrder: 0 }]

    const sameSlug = await agent.post(PATH).send(productBody(category.id, { images })).expect(409)
    expect(sameSlug.body.message).toBe("slug นี้เคยใช้กับสินค้าที่ลบไปแล้ว")
    const sameSku = await agent
      .post(PATH)
      .send(productBody(category.id, { images, slug: "new" }))
      .expect(409)
    expect(sameSku.body.message).toBe("รหัส SKU นี้เคยใช้กับสินค้าที่ลบไปแล้ว")
  })
})

describe("ปรับสต็อกของสินค้าที่ลบ", { timeout: ROUNDS_TIMEOUT }, () => {
  const expectUntouched = async (skuId: string) => {
    expect((await prisma.productSku.findUniqueOrThrow({ where: { id: skuId } })).stock).toBe(10)
    expect(await prisma.stockMovement.count()).toBe(1)
  }

  it("ลบแล้วตอบ 404 และสต็อกไม่เปลี่ยน", async () => {
    const { product, url } = await create()
    await agent.delete(url).expect(204)

    await adjust(product.skus[0].id).expect(404)
    await expectUntouched(product.skus[0].id)
  })

  it("รอการลบที่ทำอยู่ แล้วตอบ 404 โดยสต็อกไม่เปลี่ยน", async () => {
    const { product } = await create()
    const { pending } = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM product WHERE id = ${product.id}::uuid FOR UPDATE`
      await tx.product.update({ where: { id: product.id }, data: { deletedAt: new Date() } })
      const pending = adjust(product.skus[0].id).then((res) => res)
      await waitUntilBlocked()
      return { pending }
    })
    expect((await pending).status).toBe(404)
    await expectUntouched(product.skus[0].id)
  })

  it("ปรับสต็อก แก้ เปลี่ยนสถานะ ลบ และย้ายหมวดพร้อมกัน ไม่ล็อกค้างกัน", async () => {
    for (let round = 0; round < 8; round++) {
      await resetShop()
      const { category, product, url, staleForm } = await create()
      const target = await createCategory("ปลายทาง")
      const skuId = product.skus[0].id

      const [adjusted, saved, closed, removed, moved] = await Promise.all([
        adjust(skuId),
        agent.put(url).send(staleForm),
        setStatus(url, "INACTIVE"),
        agent.delete(url),
        agent.delete(`/api/v1/product-categories/${category.id}`).query({ moveTo: target.id }),
      ])

      expect(adjusted.status).toBeOneOf([201, 404])
      expect(saved.status).toBeOneOf([200, 404, 409])
      expect(saved.body.message).not.toBe(DEADLOCK_MESSAGE)
      expect(closed.status).toBeOneOf([200, 404])
      expect(removed.status).toBe(204)
      expect(moved.status).toBe(204)
      const { stock, stockMovements } = await prisma.productSku.findUniqueOrThrow({
        where: { id: skuId },
        include: { stockMovements: true },
      })
      expect(stockMovements.reduce((sum, { delta }) => sum + delta, 0)).toBe(stock)
    }
  })
})
