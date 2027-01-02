import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import type { OrderStatus } from "../generated/prisma/client"
import { createSku, login, prisma, resetShop } from "./helpers/db"

const PATH = "/api/v1/reports/products"

let manager: Awaited<ReturnType<typeof login>>

beforeAll(async () => {
  manager = await login("MANAGER")
})
beforeEach(resetShop)

/** เวลาเป็นเวลาไทย เช่น "2026-12-10 23:59:59.999" */
const thai = (text: string) => new Date(`${text.replace(" ", "T")}+07:00`)
const thaiToday = () => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)

/** ไม่มีทั้ง `skuId` และ `setId` = เค้กสั่งทำ, `picks` คือ SKU ที่เลือกในเซ็ต อย่างละ 1 ชิ้น */
type Item = {
  skuId?: string
  setId?: string
  picks?: string[]
  price: number
  quantity?: number
  name?: string
}

const seedOrder = (
  at: string,
  items: Item[],
  { status = "COMPLETED", discount = 0 }: { status?: OrderStatus; discount?: number } = {},
) => {
  const itemsTotal = items.reduce((sum, { price, quantity = 1 }) => sum + price * quantity, 0)
  return prisma.order.create({
    data: {
      requestId: randomUUID(),
      status,
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: thai("2026-12-10 12:00:00"),
      itemsTotal: itemsTotal.toFixed(2),
      discount: discount.toFixed(2),
      total: (itemsTotal - discount).toFixed(2),
      customerName: "สมใจ",
      createdAt: thai("2020-01-01 12:00:00"),
      createdById: manager.userId,
      items: {
        create: items.map(
          ({ skuId, setId, picks = [], price, quantity = 1, name = "ชื่อตอนขาย" }) => ({
            type: setId ? ("SET" as const) : skuId ? ("SKU" as const) : ("CUSTOM" as const),
            skuId,
            setId,
            name,
            unitPrice: price.toFixed(2),
            quantity,
            components: {
              create: picks.map((pick) => ({
                skuId: pick,
                name: "คุกกี้",
                skuCode: "COOKIE",
                listPrice: "35.00",
                extraPrice: "10.00",
                quantity: 1,
              })),
            },
          }),
        ),
      },
      activities: {
        create: {
          type: "STATUS_CHANGED",
          toStatus: status,
          createdAt: thai(at),
          createdById: manager.userId,
        },
      },
    },
  })
}

const get = async (path: string, startDate: string, endDate: string) => {
  const res = await manager.agent.get(path).query({ startDate, endDate })
  expect(res.status, JSON.stringify(res.body)).toBe(200)
  return res.body.data
}
const report = (startDate: string, endDate = startDate) => get(PATH, startDate, endDate)
const salesReport = (startDate: string, endDate = startDate) =>
  get("/api/v1/reports/sales", startDate, endDate)

const sumOf = (rows: { amount: string }[]) =>
  rows.reduce((total, { amount }) => total + Number(amount), 0).toFixed(2)

it("ยังไม่มีออเดอร์ที่สำเร็จได้รายการว่าง", async () => {
  expect(await report("2026-12-10", "2026-12-11")).toEqual({
    range: { startDate: "2026-12-10", endDate: "2026-12-11" },
    itemsTotal: "0.00",
    rows: [],
  })
})

it("รวมทุก SKU และทุกราคาของสินค้าเดียวกัน เรียงตามยอด พร้อมสัดส่วน", async () => {
  const small = await createSku(0, "CHOC")
  const large = await prisma.productSku.create({
    data: { productId: small.productId, sku: "CHOC-L", price: "900.00" },
  })
  const other = await createSku(0, "VANILLA")
  await seedOrder("2026-12-10 10:00:00", [
    { skuId: small.id, price: 100.1, quantity: 2 },
    { skuId: other.id, price: 600 },
  ])
  await seedOrder("2026-12-10 11:00:00", [
    { skuId: large.id, price: 900.2 },
    { skuId: small.id, price: 90, quantity: 3 },
  ])
  // ราคาและชื่อปัจจุบันไม่เปลี่ยนยอดเก่า
  await prisma.productSku.update({ where: { id: small.id }, data: { price: "1.00" } })

  expect(await report("2026-12-10")).toMatchObject({
    itemsTotal: "1970.40",
    rows: [
      {
        type: "PRODUCT",
        productId: small.productId,
        setId: null,
        name: "CHOC",
        isDeleted: false,
        quantity: 6,
        amount: "1370.40",
        share: 69.5,
      },
      {
        productId: other.productId,
        name: "VANILLA",
        isDeleted: false,
        quantity: 1,
        amount: "600.00",
        share: 30.5,
      },
    ],
  })
})

it("เค้กสั่งทำเป็นแถวเดียว และไม่ส่งชื่อที่พนักงานพิมพ์", async () => {
  await seedOrder("2026-12-10 10:00:00", [{ price: 1200, name: "เค้กวันเกิดน้องมะลิ" }])
  await seedOrder("2026-12-10 11:00:00", [{ price: 800, quantity: 2, name: "เค้กคุณสมใจ" }])

  const data = await report("2026-12-10")
  expect(data.rows).toEqual([
    {
      type: "CUSTOM",
      productId: null,
      setId: null,
      name: null,
      isDeleted: false,
      quantity: 3,
      amount: "2800.00",
      share: 100,
    },
  ])
  expect(JSON.stringify(data)).not.toMatch(/มะลิ|สมใจ/)
})

it("ยอดทั้งหมดเป็น 0 ไม่มีสัดส่วน", async () => {
  await seedOrder("2026-12-10 10:00:00", [{ price: 0 }])
  expect((await report("2026-12-10")).rows).toMatchObject([{ amount: "0.00", share: null }])
})

describe("ตรงกับรายงานยอดขาย", () => {
  it("นับออเดอร์ชุดเดียวกัน ตัดวันตามเวลาไทย และยอดเป็นก่อนหักส่วนลด", async () => {
    const { id: skuId } = await createSku(0)
    await seedOrder("2026-12-09 23:59:59.999", [{ skuId, price: 1 }])
    await seedOrder("2026-12-10 00:00:00.000", [{ skuId, price: 10.1 }, { price: 50 }], {
      discount: 20.05,
    })
    await seedOrder("2026-12-11 23:59:59.999", [{ skuId, price: 100, quantity: 2 }], {
      discount: 200,
    })
    await seedOrder("2026-12-12 00:00:00.000", [{ skuId, price: 1000 }])
    await seedOrder("2026-12-10 12:00:00", [{ skuId, price: 5000 }], { status: "CANCELLED" })
    await seedOrder("2026-12-10 12:00:00", [{ skuId, price: 5000 }], { status: "READY" })

    const data = await report("2026-12-10", "2026-12-11")
    const { current } = await salesReport("2026-12-10", "2026-12-11")
    expect(data.itemsTotal).toBe("260.10")
    expect(sumOf(data.rows)).toBe("260.10")
    expect(current).toMatchObject({ itemsTotal: "260.10", discount: "220.05", sales: "40.05" })
  })

  it("ขายผ่าน API จริง แล้วเปลี่ยนชื่อและลบสินค้า ยอดเดิมยังอยู่ครบ", async () => {
    const renamed = await createSku(10, "RENAMED")
    const deleted = await createSku(10, "DELETED")
    const created = await manager.agent
      .post("/api/v1/orders")
      .send({
        requestId: randomUUID(),
        channel: "LINE",
        fulfillment: "PICKUP",
        dueAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        discount: "150.00",
        discountReason: "ลูกค้าประจำ",
        items: [
          { type: "SKU", skuId: renamed.id, unitPrice: "350.00", quantity: 2 },
          { type: "SKU", skuId: deleted.id, unitPrice: "350.00", quantity: 1 },
          { type: "CUSTOM", name: "เค้กคุณสมใจ", unitPrice: "1200.00", quantity: 1 },
        ],
      })
      .expect(201)
    const path = `/api/v1/orders/${created.body.data.id}`
    for (const to of ["CONFIRMED", "IN_PRODUCTION", "READY", "COMPLETED"]) {
      const { status, updatedAt } = (await manager.agent.get(path).expect(200)).body.data
      await manager.agent
        .post(`${path}/status`)
        .send({ from: status, to, updatedAt, reason: "ทดสอบ" })
        .expect(200)
    }
    await prisma.product.update({ where: { id: renamed.productId }, data: { name: "ชื่อใหม่" } })
    await manager.agent.delete(`/api/v1/products/${deleted.productId}`).expect(204)

    const data = await report(thaiToday())
    const { current } = await salesReport(thaiToday())
    expect(data.rows).toMatchObject([
      { productId: null, amount: "1200.00" },
      { name: "ชื่อใหม่", isDeleted: false, quantity: 2, amount: "700.00" },
      { name: "DELETED", isDeleted: true, quantity: 1, amount: "350.00" },
    ])
    expect(current).toMatchObject({ itemsTotal: "2250.00", discount: "150.00", sales: "2100.00" })
    expect([data.itemsTotal, sumOf(data.rows)]).toEqual([current.itemsTotal, current.itemsTotal])
  })
})

describe("เซ็ต", () => {
  const createSet = (name: string) => prisma.productSet.create({ data: { name, price: "590.00" } })

  it("เป็นแถวเดียวไม่ว่าเลือกอะไร ไม่รวมกับเค้กสั่งทำ และไม่เพิ่มจำนวนของสินค้าเดี่ยว", async () => {
    const [a, b] = [await createSku(0, "A"), await createSku(0, "B")]
    const [set, other] = [await createSet("เซ็ตปีใหม่"), await createSet("เซ็ตเล็ก")]
    await seedOrder(
      "2026-12-10 10:00:00",
      [
        { setId: set.id, picks: [a.id, b.id], price: 610, quantity: 2 },
        { setId: set.id, picks: [b.id], price: 600.5 },
        { skuId: a.id, price: 350, quantity: 3 },
        { price: 1200 },
      ],
      { discount: 100 },
    )
    await seedOrder("2026-12-10 11:00:00", [{ setId: other.id, picks: [a.id], price: 200 }])

    const data = await report("2026-12-10")
    expect(data.rows).toMatchObject([
      {
        type: "SET",
        setId: set.id,
        productId: null,
        name: "เซ็ตปีใหม่",
        isDeleted: false,
        quantity: 3,
        amount: "1820.50",
      },
      { type: "CUSTOM", setId: null, productId: null, quantity: 1, amount: "1200.00" },
      { type: "PRODUCT", setId: null, productId: a.productId, quantity: 3, amount: "1050.00" },
      { type: "SET", setId: other.id, quantity: 1, amount: "200.00" },
    ])
    const { current } = await salesReport("2026-12-10")
    expect([data.itemsTotal, sumOf(data.rows)]).toEqual([current.itemsTotal, current.itemsTotal])
  })

  it("เปลี่ยนชื่อหรือลบเซ็ต ยอดเดิมยังอยู่ และเรียงชื่อรวมกับสินค้า", async () => {
    const { id: skuId } = await createSku(0, "B")
    const [renamed, deleted] = [await createSet("ชื่อเดิม"), await createSet("C")]
    await seedOrder("2026-12-10 10:00:00", [
      { setId: deleted.id, price: 100 },
      { skuId, price: 100 },
      { price: 100 },
      { setId: renamed.id, price: 100 },
    ])
    await prisma.productSet.update({ where: { id: renamed.id }, data: { name: "A" } })
    await prisma.productSet.update({ where: { id: deleted.id }, data: { deletedAt: new Date() } })

    expect((await report("2026-12-10")).rows).toMatchObject([
      { type: "SET", name: "A", isDeleted: false },
      { type: "PRODUCT", name: "B", isDeleted: false },
      { type: "SET", name: "C", isDeleted: true },
      { type: "CUSTOM", name: null, isDeleted: false },
    ])
  })
})

it("ลบเฉพาะ SKU ไม่ใช่การลบสินค้า", async () => {
  const sku = await createSku(0)
  await seedOrder("2026-12-10 10:00:00", [{ skuId: sku.id, price: 100 }])
  await prisma.productSku.update({ where: { id: sku.id }, data: { deletedAt: new Date() } })
  expect((await report("2026-12-10")).rows).toMatchObject([{ isDeleted: false }])
})

it("ยอดเท่ากันเรียงตามจำนวน แล้วตามชื่อ เค้กสั่งทำอยู่ท้าย", async () => {
  const [b, a, many] = [await createSku(0, "B"), await createSku(0, "A"), await createSku(0, "Z")]
  await seedOrder("2026-12-10 10:00:00", [
    { price: 100 },
    { skuId: b.id, price: 100 },
    { skuId: a.id, price: 100 },
    { skuId: many.id, price: 50, quantity: 2 },
  ])
  const { rows } = await report("2026-12-10")
  expect(rows.map(({ name }: { name: string | null }) => name)).toEqual(["Z", "A", "B", null])
})

it("ช่วงเกิน 366 วันหรือไม่ส่งช่วงได้ 400", async () => {
  await manager.agent.get(PATH).expect(400)
  await manager.agent
    .get(PATH)
    .query({ startDate: "2025-01-01", endDate: "2026-01-02" })
    .expect(400)
})

it.each([
  ["ADMIN", 200],
  ["MANAGER", 200],
  ["STAFF", 403],
  ["KITCHEN", 403],
] as const)("%s ได้ %i", async (role, status) => {
  const { agent } = await login(role)
  await agent.get(PATH).query({ startDate: "2026-12-10", endDate: "2026-12-10" }).expect(status)
})
