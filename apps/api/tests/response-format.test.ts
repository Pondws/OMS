import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { createCategory, createSku, login, prisma, productBody, resetShop } from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

const createBody = {
  "/product-categories": { name: "ก" },
  "/product-tags": { name: "ก" },
  "/product-variants": { name: "ก", options: [{ name: "เล็ก", colorHex: null }] },
}

describe.each(Object.entries(createBody))("%s", (path, body) => {
  it("รายการตอบ { data, meta } รายตัวและ options ตอบ { data }", async () => {
    const created = await agent.post(path).send(body).expect(201)
    const { id } = created.body.data
    expect(created.body).toEqual({ data: expect.objectContaining({ name: "ก" }) })

    const list = await agent.get(path).query({ page: 1, limit: 10 }).expect(200)
    expect(list.body).toEqual({
      data: [expect.objectContaining({ id })],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })

    const detail = await agent.get(`${path}/${id}`).expect(200)
    expect(detail.body).toEqual({ data: expect.objectContaining({ id }) })

    const options = await agent.get(`${path}/options`).expect(200)
    expect(options.body).toEqual({ data: [expect.objectContaining({ value: id, label: "ก" })] })
  })

  it("id ที่ไม่ใช่ uuid และ query ผิดตอบ 400", async () => {
    await agent.get(`${path}/abc`).expect(400)
    await agent.get(path).query({ page: 0 }).expect(400)
  })
})

describe.each(["/product-categories", "/product-tags"])("%s แก้ไขและลบ", (path) => {
  it("แก้ไขตอบ { data } ลบตอบ 204", async () => {
    const created = await agent.post(path).send({ name: "ก" }).expect(201)
    const url = `${path}/${created.body.data.id}`

    const updated = await agent.put(url).send({ name: "ข", status: "INACTIVE" }).expect(200)
    expect(updated.body).toEqual({
      data: expect.objectContaining({ name: "ข", status: "INACTIVE" }),
    })

    const deleted = await agent.delete(url).expect(204)
    expect(deleted.text).toBe("")
    await agent.get(url).expect(404)
  })

  it("id ที่ไม่ใช่ uuid ตอบ 400", async () => {
    await agent.put(`${path}/abc`).send({ name: "ก" }).expect(400)
    await agent.delete(`${path}/abc`).expect(400)
  })
})

describe("/inventory", () => {
  it("รายการตอบ { data, meta } รายตัวและปรับสต็อกตอบ { data }", async () => {
    const sku = await createSku(10)

    const list = await agent.get("/inventory").expect(200)
    expect(list.body).toEqual({
      data: [expect.objectContaining({ id: sku.id })],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })

    const detail = await agent.get(`/inventory/${sku.id}`).expect(200)
    expect(detail.body).toEqual({ data: expect.objectContaining({ id: sku.id, stock: 10 }) })

    const adjusted = await agent
      .post("/inventory/adjustments")
      .send({ skuId: sku.id, type: "RESTOCK", quantity: 1 })
      .expect(201)
    expect(adjusted.body).toEqual({ data: expect.objectContaining({ skuId: sku.id, stock: 11 }) })
  })

  it("id ที่ไม่ใช่ uuid ตอบ 400", async () => {
    await agent.get("/inventory/abc").expect(400)
  })
})

describe("POST /products", () => {
  it("ตอบ { data }", async () => {
    const category = await createCategory()
    const res = await agent.post("/products").send(productBody(category.id)).expect(201)
    expect(res.body).toEqual({ data: expect.objectContaining({ slug: "chocolate-cake" }) })
  })

  it("slug ภาษาไทยตอบ 400", async () => {
    const category = await createCategory()
    const res = await agent.post("/products").send(productBody(category.id, { slug: "เค้ก" }))
    expect(res.status).toBe(400)
    expect(res.body.errors).toEqual([expect.objectContaining({ field: "slug" })])
    expect(await prisma.product.count()).toBe(0)
  })
})

describe("POST /upload-image", () => {
  it("ไม่มีไฟล์ตอบ 400 พร้อม message", async () => {
    const res = await agent.post("/upload-image").field("folder", "products")
    expect(res.status).toBe(400)
    expect(res.body).toEqual({ message: "ไม่พบไฟล์" })
  })

  it("folder ไม่ถูกต้องตอบ 400", async () => {
    await agent.post("/upload-image").field("folder", randomUUID()).expect(400)
  })

  it("สำเร็จตอบ { data }", async () => {
    const { supabase } = await import("../src/lib/supabase")
    const bucket = supabase.storage.from("images")
    const upload = vi
      .spyOn(Object.getPrototypeOf(bucket), "upload")
      .mockResolvedValue({ data: {}, error: null })

    const res = await agent
      .post("/upload-image")
      .field("folder", "products")
      .attach("images", Buffer.from("x"), { filename: "a.png", contentType: "image/png" })
    upload.mockRestore()

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      data: [{ url: expect.any(String), path: expect.stringMatching(/^products\//) }],
    })
  })
})
