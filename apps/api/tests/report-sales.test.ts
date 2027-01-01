import { randomUUID } from "node:crypto"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { OrderStatus, Prisma } from "../generated/prisma/client"
import { login, prisma, resetShop } from "./helpers/db"

const PATH = "/api/v1/reports/sales"
const DAY_MS = 24 * 60 * 60 * 1000

let manager: Awaited<ReturnType<typeof login>>

beforeAll(async () => {
  manager = await login("MANAGER")
})
beforeEach(resetShop)
afterEach(() => vi.useRealTimers())

type OrderData = Partial<Omit<Prisma.OrderUncheckedCreateInput, "activities">>

/** เวลาเป็นเวลาไทย เช่น "2026-12-10 23:59" */
const thai = (text: string) => new Date(`${text.replace(" ", "T")}:00+07:00`)
const thaiToday = () => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)

const seedOrder = (
  changes: [to: OrderStatus, at: Date][],
  { itemsTotal = "100.00", discount = "0.00", deliveryFee = "0.00", ...data }: OrderData = {},
) =>
  prisma.order.create({
    data: {
      requestId: randomUUID(),
      status: changes.at(-1)?.[0] ?? "PENDING",
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: thai("2026-12-10 12:00"),
      itemsTotal,
      discount,
      deliveryFee,
      total: (Number(itemsTotal) - Number(discount) + Number(deliveryFee)).toFixed(2),
      // นอกทุกช่วงที่เทสต์ จำนวนออเดอร์ใหม่จึงนับเฉพาะที่ตั้งใจ
      createdAt: thai("2020-01-01 12:00"),
      createdById: manager.userId,
      ...data,
      activities: {
        create: changes.map(([toStatus, createdAt]) => ({
          type: "STATUS_CHANGED" as const,
          toStatus,
          createdAt,
          createdById: manager.userId,
        })),
      },
    },
  })
const seedCompleted = (at: string, data?: OrderData) => seedOrder([["COMPLETED", thai(at)]], data)

const report = async (startDate: string, endDate = startDate) => {
  const res = await manager.agent.get(PATH).query({ startDate, endDate })
  expect(res.status, JSON.stringify(res.body)).toBe(200)
  return res.body.data
}

describe("ยอดขาย", () => {
  it("ยังไม่มีออเดอร์ได้ 0 และไม่มีค่าเฉลี่ย", async () => {
    const zero = {
      itemsTotal: "0.00",
      discount: "0.00",
      discountedOrders: 0,
      sales: "0.00",
      deliveryFee: "0.00",
      orders: 0,
      averageOrder: null,
      newOrders: 0,
      cancelledOrders: 0,
    }
    expect(await report("2026-12-10")).toEqual({
      range: { startDate: "2026-12-10", endDate: "2026-12-10" },
      previousRange: { startDate: "2026-12-09", endDate: "2026-12-09", until: null },
      current: zero,
      previous: zero,
      changes: {
        sales: { difference: "0.00", percent: null },
        orders: { difference: 0, percent: null },
        averageOrder: null,
        discount: { difference: "0.00", percent: null },
      },
      series: {
        unit: "day",
        points: [{ startDate: "2026-12-10", endDate: "2026-12-10", orders: 0, sales: "0.00" }],
      },
      channels: [],
    })
  })

  it("หักส่วนลด แยกค่าส่ง และปัดค่าเฉลี่ย 2 ตำแหน่ง", async () => {
    await seedCompleted("2026-12-10 10:00", { itemsTotal: "1000.50", discount: "100.25" })
    await seedCompleted("2026-12-10 11:00", { itemsTotal: "500.00", deliveryFee: "60.00" })
    await seedCompleted("2026-12-10 12:00", { itemsTotal: "0.10" })

    expect((await report("2026-12-10")).current).toMatchObject({
      itemsTotal: "1500.60",
      discount: "100.25",
      discountedOrders: 1,
      sales: "1400.35",
      deliveryFee: "60.00",
      orders: 3,
      averageOrder: "466.78",
    })
  })

  it("ตัดวันตามเวลาไทยของเวลาที่สำเร็จ ไม่ใช่วันที่สร้างหรือวันรับ", async () => {
    await seedCompleted("2026-12-09 23:59", { itemsTotal: "1.00" })
    await seedCompleted("2026-12-10 00:00", {
      itemsTotal: "10.00",
      createdAt: thai("2026-11-20 12:00"),
      dueAt: thai("2026-12-15 12:00"),
    })
    await seedCompleted("2026-12-10 23:59", { itemsTotal: "100.00" })
    await seedCompleted("2026-12-11 00:00", { itemsTotal: "1000.00" })

    const { current, previous, series } = await report("2026-12-10")
    expect(current).toMatchObject({ sales: "110.00", orders: 2, newOrders: 0 })
    expect(previous).toMatchObject({ sales: "1.00", orders: 1 })
    expect(series.points).toMatchObject([{ sales: "110.00", orders: 2 }])
  })

  it("นับเฉพาะออเดอร์ที่สำเร็จ และย้อนสถานะก่อนสำเร็จแล้วนับครั้งเดียว", async () => {
    const at = thai("2026-12-10 10:00")
    await seedOrder([
      ["READY", at],
      ["IN_PRODUCTION", at],
      ["READY", at],
      ["COMPLETED", at],
    ])
    await seedOrder([["READY", at]])
    await seedOrder([["CANCELLED", at]], { receivedAmount: "100.00" })

    expect((await report("2026-12-10")).current).toMatchObject({ sales: "100.00", orders: 1 })
  })

  it("ค้างเงินหรือคืนเงินแล้วยอดขายเท่าเดิม", async () => {
    await seedCompleted("2026-12-10 10:00")
    await seedCompleted("2026-12-10 10:00", { receivedAmount: "100.00", refundedAmount: "100.00" })

    expect((await report("2026-12-10")).current).toMatchObject({ sales: "200.00", orders: 2 })
  })

  it("สำเร็จ คืนเงิน และล้างข้อมูลลูกค้าผ่าน API จริง ยอดขายไม่เปลี่ยน", async () => {
    const order = await seedOrder([["READY", thai("2026-12-10 10:00")]], {
      receivedAmount: "100.00",
      customerName: "สมใจ",
    })
    await manager.agent
      .post(`/api/v1/orders/${order.id}/status`)
      .send({ from: "READY", to: "COMPLETED", updatedAt: order.updatedAt })
      .expect(200)
    const before = await report(thaiToday())
    expect(before.current).toMatchObject({ sales: "100.00", orders: 1 })

    await manager.agent
      .post("/api/v1/payments/refunds")
      .send({
        requestId: randomUUID(),
        orderId: order.id,
        method: "CASH",
        amount: "40.00",
        reason: "เค้กเสียหาย",
      })
      .expect(201)
    await manager.agent
      .delete(`/api/v1/orders/${order.id}/personal-data`)
      .send({ isOpenMoneyShown: true })
      .expect(204)

    expect((await report(thaiToday())).current).toEqual(before.current)
  })

  it("ไม่ส่งข้อมูลของลูกค้า", async () => {
    await seedCompleted("2026-12-10 10:00", { customerName: "สมใจ", customerPhone: "0812345678" })
    expect(JSON.stringify(await report("2026-12-10"))).not.toMatch(/สมใจ|0812345678/)
  })
})

it("ออเดอร์ใหม่นับวันที่สร้างทุกสถานะ ส่วนยกเลิกนับวันที่ยกเลิก", async () => {
  await seedOrder([], { createdAt: thai("2026-12-10 00:00") })
  await seedOrder([["CANCELLED", thai("2026-12-12 10:00")]], {
    createdAt: thai("2026-12-10 23:59"),
  })
  await seedOrder([["CANCELLED", thai("2026-12-10 10:00")]], {
    createdAt: thai("2026-12-09 23:59"),
  })

  const { current, previous } = await report("2026-12-10")
  expect(current).toMatchObject({ newOrders: 2, cancelledOrders: 1, orders: 0 })
  expect(previous).toMatchObject({ newOrders: 1, cancelledOrders: 0 })
})

describe("ช่วงก่อน", () => {
  it("ยาวเท่ากันและอยู่ติดกัน พร้อมส่วนต่าง", async () => {
    await seedCompleted("2026-12-07 23:59", { itemsTotal: "9999.00" })
    await seedCompleted("2026-12-08 00:00", { itemsTotal: "300.00", discount: "50.00" })
    await seedCompleted("2026-12-09 23:59", { itemsTotal: "50.00" })
    await seedCompleted("2026-12-10 10:00", { itemsTotal: "400.00" })

    const { previousRange, previous, changes } = await report("2026-12-10", "2026-12-11")
    expect(previousRange).toEqual({ startDate: "2026-12-08", endDate: "2026-12-09", until: null })
    expect(previous).toMatchObject({ sales: "300.00", orders: 2 })
    expect(changes).toEqual({
      sales: { difference: "100.00", percent: 33.3 },
      orders: { difference: -1, percent: -50 },
      averageOrder: { difference: "250.00", percent: 166.7 },
      discount: { difference: "-50.00", percent: -100 },
    })
  })

  it("รวมวันนี้: ตัดช่วงก่อนที่เวลาเดียวกัน", async () => {
    const today = thaiToday()
    const now = thai(`${today} 12:00`)
    vi.useFakeTimers({ toFake: ["Date"], now })
    const yesterday = new Date(now.getTime() - DAY_MS)
    await seedOrder([["COMPLETED", new Date(yesterday.getTime() - 1)]])
    await seedOrder([["COMPLETED", yesterday]])
    await seedOrder([], { createdAt: yesterday })

    const { previousRange, previous } = await report(today)
    expect(previousRange.until).toBe(yesterday.toISOString())
    expect(previous).toMatchObject({ orders: 1, newOrders: 0 })
  })
})

describe("กราฟและช่องทาง", () => {
  it("ไม่เกิน 31 วันเป็นรายวัน และวันที่ไม่มียอดเป็น 0", async () => {
    await seedCompleted("2026-12-01 00:00")
    await seedCompleted("2026-12-31 23:59", { itemsTotal: "250.00" })

    const { series } = await report("2026-12-01", "2026-12-31")
    expect(series.unit).toBe("day")
    expect(series.points).toHaveLength(31)
    expect(series.points[0]).toMatchObject({ startDate: "2026-12-01", sales: "100.00" })
    expect(series.points[1]).toMatchObject({ startDate: "2026-12-02", sales: "0.00", orders: 0 })
    expect(series.points[30]).toMatchObject({ startDate: "2026-12-31", sales: "250.00" })
  })

  it("เกิน 31 วันเป็นรายเดือน เดือนที่ไม่เต็มบอกวันจริง", async () => {
    await seedCompleted("2026-11-30 23:59")
    await seedCompleted("2026-12-01 00:00", { itemsTotal: "250.00" })

    expect((await report("2026-11-30", "2026-12-31")).series).toEqual({
      unit: "month",
      points: [
        { startDate: "2026-11-30", endDate: "2026-11-30", orders: 1, sales: "100.00" },
        { startDate: "2026-12-01", endDate: "2026-12-31", orders: 1, sales: "250.00" },
      ],
    })
  })

  it("ช่องทางเรียงตามยอด และทุกส่วนรวมกันเท่ากับยอดขาย", async () => {
    await seedCompleted("2026-12-01 10:00", { itemsTotal: "100.10" })
    await seedCompleted("2026-12-02 10:00", { itemsTotal: "300.20", channel: "LINE" })
    await seedCompleted("2026-12-03 10:00", {
      itemsTotal: "50.30",
      discount: "0.05",
      channel: "LINE",
    })

    const { current, series, channels } = await report("2026-12-01", "2026-12-05")
    expect(channels).toEqual([
      { channel: "LINE", orders: 2, sales: "350.45" },
      { channel: "STORE", orders: 1, sales: "100.10" },
    ])
    const sum = (rows: { sales: string }[]) =>
      rows.reduce((total, row) => total + Number(row.sales), 0).toFixed(2)
    expect([sum(series.points), sum(channels)]).toEqual([current.sales, current.sales])
  })
})

describe("ช่วงวันที่ขอได้", () => {
  it.each([
    ["ไม่ส่งวัน", {}],
    ["ส่งวันเดียว", { startDate: "2026-12-10" }],
    ["กลับด้าน", { startDate: "2026-12-10", endDate: "2026-12-09" }],
    ["367 วัน", { startDate: "2025-01-01", endDate: "2026-01-02" }],
    ["วันที่ไม่มีจริง", { startDate: "2026-02-30", endDate: "2026-03-01" }],
  ])("%s ได้ 400", async (_name, query) => {
    await manager.agent.get(PATH).query(query).expect(400)
  })

  it("366 วันได้", async () => {
    expect((await report("2025-01-01", "2026-01-01")).series.points).toHaveLength(13)
  })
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
