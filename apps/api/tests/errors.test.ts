import { randomUUID } from "node:crypto"
import request from "supertest"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import app from "../src/app"
import { createCategory, createSku, login, prisma, resetShop } from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

describe("ไม่ได้ล็อกอิน", () => {
  it.each([
    ["get", "/api/v1/inventory"],
    ["post", "/api/v1/inventory/adjustments"],
    ["post", "/api/v1/products"],
    ["get", "/api/v1/product-categories"],
    ["get", "/api/v1/product-tags"],
    ["get", "/api/v1/product-sets"],
    ["get", "/api/v1/variant-attributes"],
    ["post", "/api/v1/upload-image"],
    ["post", "/api/v1/order-files"],
    ["get", "/api/v1/customers"],
  ] as const)("%s %s ตอบ 401", async (method, path) => {
    await request(app)[method](path).expect(401)
  })
})

it.each([
  ["get", "/inventory"],
  ["post", "/products"],
  ["get", "/product-categories"],
  ["get", "/product-tags"],
  ["get", "/variant-attributes"],
  ["post", "/upload-image"],
] as const)("path เดิม %s %s ตอบ 404 แม้ล็อกอินแล้ว", async (method, path) => {
  await agent[method](path).expect(404)
})

describe.each([
  ["/api/v1/product-categories", (slug: string) => ({ slug })],
  ["/api/v1/product-tags", () => ({})],
])("%s", (path, extra) => {
  it("ชื่อซ้ำตอบ 409 ทั้งตอนสร้างและแก้ไข", async () => {
    await agent
      .post(path)
      .send({ name: "ก", ...extra("a") })
      .expect(201)
    const other = await agent
      .post(path)
      .send({ name: "ข", ...extra("b") })
      .expect(201)

    const created = await agent.post(path).send({ name: "ก", ...extra("c") })
    expect(created.status).toBe(409)
    expect(created.body.message).toBe("ชื่อนี้ถูกใช้แล้ว")

    await agent
      .put(`${path}/${other.body.data.id}`)
      .send({ name: "ก", ...extra("b"), updatedAt: other.body.data.updatedAt })
      .expect(409, { message: "ชื่อนี้ถูกใช้แล้ว" })
  })

  it("ไม่พบรายการตอบ 404 ทั้งดู แก้ไข และลบ", async () => {
    const url = `${path}/${randomUUID()}`
    await agent.get(url).expect(404)
    await agent
      .put(url)
      .send({ name: "ก", ...extra("a"), updatedAt: new Date() })
      .expect(404)
    await agent.delete(url).expect(404)
  })

  it("ข้อมูลไม่ครบตอบ 400", async () => {
    await agent.post(path).send({}).expect(400)
  })

  it.each([
    ["ว่าง", ""],
    ["มีแต่ช่องว่าง", "   "],
    ["ยาวเกิน 100 ตัว", "ก".repeat(101)],
  ])("ชื่อ%sตอบ 400 ทั้งตอนสร้างและแก้ไข", async (_, name) => {
    const { body } = await agent
      .post(path)
      .send({ name: "ก", ...extra("a") })
      .expect(201)

    await agent
      .post(path)
      .send({ name, ...extra("b") })
      .expect(400)
    await agent
      .put(`${path}/${body.data.id}`)
      .send({ name, ...extra("a"), updatedAt: body.data.updatedAt })
      .expect(400)
  })

  it("ตัดช่องว่างหัวท้ายของชื่อทั้งตอนสร้างและแก้ไข", async () => {
    const created = await agent
      .post(path)
      .send({ name: " ก ", ...extra("a") })
      .expect(201)
    expect(created.body.data.name).toBe("ก")

    const url = `${path}/${created.body.data.id}`
    const updated = await agent
      .put(url)
      .send({ name: " ข ", ...extra("a"), updatedAt: created.body.data.updatedAt })
      .expect(200)
    expect(updated.body.data.name).toBe("ข")
  })
})

describe("/api/v1/variant-attributes", () => {
  it("ชื่อซ้ำตอบ 409 และไม่พบรายการตอบ 404", async () => {
    const body = {
      name: "ขนาด",
      code: "SIZE",
      options: [{ name: "1 ปอนด์", code: "1LB", colorHex: null }],
    }
    await agent.post("/api/v1/variant-attributes").send(body).expect(201)
    await agent.post("/api/v1/variant-attributes").send(body).expect(409)
    await agent.get(`/api/v1/variant-attributes/${randomUUID()}`).expect(404)
  })
})

describe("DELETE /product-categories/:id", () => {
  it("ยังมีสินค้าอยู่ตอบ 409 และไม่ลบ", async () => {
    await createSku(1)
    const category = await prisma.productCategory.findFirstOrThrow()

    const res = await agent.delete(`/api/v1/product-categories/${category.id}`)

    expect(res.status).toBe(409)
    expect(res.body.message).toBe("ยังมีสินค้าใช้หมวดหมู่นี้อยู่")
    expect(await prisma.productCategory.count()).toBe(1)
  })

  it("ไม่มีสินค้าแล้วลบได้", async () => {
    const category = await createCategory()
    await agent.delete(`/api/v1/product-categories/${category.id}`).expect(204)
    expect(await prisma.productCategory.count()).toBe(0)
  })
})

it("JSON ผิดรูปแบบตอบ 400", async () => {
  const res = await agent
    .post("/api/v1/product-tags")
    .set("Content-Type", "application/json")
    .send('{"name":')
  expect(res.status).toBe(400)
  expect(res.body.message).toBe("รูปแบบ JSON ไม่ถูกต้อง")
})

it("ข้อมูลเกินขนาดที่รับได้ตอบ 413 พร้อมบอกว่าต้องทำอย่างไร", async () => {
  const res = await agent.post("/api/v1/customers").send({ name: "ก".repeat(40_000) })
  expect(res.status).toBe(413)
  expect(res.body).toEqual({
    message: "ข้อมูลมีขนาดใหญ่เกินไป กรุณาลดข้อความหรือจำนวนรายการแล้วลองใหม่",
  })
})
