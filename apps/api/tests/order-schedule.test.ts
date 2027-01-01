import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import type { OrderStatus, Prisma } from "../generated/prisma/client"
import { login, prisma, resetShop } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Row = { id: string; number: number }

const PATH = "/api/v1/orders/schedule"
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

let staff: Session
let kitchen: Session

beforeAll(async () => {
  staff = await login("STAFF")
  kitchen = await login("KITCHEN")
})
beforeEach(resetShop)

/** วันตามเวลาไทย คำนวณแยกจากโค้ดที่ทดสอบ */
const dayOf = (offset = 0) =>
  new Date(Date.now() + 7 * HOUR + offset * DAY).toISOString().slice(0, 10)
const at = (time: string, offset = 0) => new Date(`${dayOf(offset)}T${time}+07:00`)

const orderData = (
  data: Partial<Prisma.OrderCreateManyInput> = {},
): Prisma.OrderCreateManyInput => ({
  requestId: randomUUID(),
  status: "CONFIRMED",
  channel: "STORE",
  fulfillment: "PICKUP",
  dueAt: at("12:00:00"),
  itemsTotal: "1000",
  total: "1000",
  createdById: staff.userId,
  ...data,
})
const DELIVERY = {
  fulfillment: "DELIVERY",
  recipientName: "ผู้รับ",
  recipientPhone: "0822222222",
  address: "1 ถนนสุขุมวิท",
  postalCode: "10110",
} as const
const seed = (data?: Partial<Prisma.OrderCreateManyInput>) =>
  prisma.order.create({ data: orderData(data) })

const get = async (query: Record<string, unknown> = {}) =>
  (
    await staff.agent
      .get(PATH)
      .query({ day: dayOf(), ...query })
      .expect(200)
  ).body
const ids = (rows: Row[]) => rows.map(({ id }) => id)

it("ส่งข้อมูลที่ต้องใช้ส่งมอบ พร้อมยอดที่ต้องเก็บและสลิปรอตรวจ", async () => {
  const order = await seed({
    ...DELIVERY,
    status: "READY",
    customerName: "สมใจ",
    customerPhone: "0811111111",
    receivedAmount: "500",
    refundedAmount: "100",
  })
  await prisma.orderItem.createMany({
    data: [
      {
        orderId: order.id,
        type: "CUSTOM",
        name: "เค้กวันเกิด",
        unitPrice: "900",
        quantity: 1,
        sortOrder: 0,
      },
      {
        orderId: order.id,
        type: "CUSTOM",
        name: "คัพเค้ก",
        unitPrice: "50",
        quantity: 2,
        sortOrder: 1,
      },
    ],
  })
  const payment = (data: Pick<Prisma.PaymentCreateManyInput, "kind" | "status" | "amount">) => ({
    requestId: randomUUID(),
    orderId: order.id,
    method: "TRANSFER" as const,
    createdById: staff.userId,
    ...data,
  })
  await prisma.payment.createMany({
    data: [
      payment({ kind: "RECEIPT", status: "CONFIRMED", amount: "500" }),
      payment({ kind: "REFUND", status: "CONFIRMED", amount: "100" }),
      payment({ kind: "RECEIPT", status: "PENDING", amount: "250.5" }),
      payment({ kind: "RECEIPT", status: "REJECTED", amount: "70" }),
    ],
  })

  expect(await get()).toEqual({
    data: {
      orders: [
        {
          id: order.id,
          number: order.number,
          status: "READY",
          dueAt: order.dueAt.toISOString(),
          fulfillment: "DELIVERY",
          customerName: "สมใจ",
          customerPhone: "0811111111",
          recipientName: "ผู้รับ",
          recipientPhone: "0822222222",
          address: "1 ถนนสุขุมวิท",
          postalCode: "10110",
          outstanding: "600.00",
          pendingAmount: "250.50",
          items: [
            { name: "เค้กวันเกิด", variantLabel: null, quantity: 1 },
            { name: "คัพเค้ก", variantLabel: null, quantity: 2 },
          ],
        },
      ],
      overdue: [],
    },
    meta: { total: 1, overdueTotal: 0 },
  })
})

it("ตัดวันตามเวลาไทย และเรียงตามเวลานัดแล้วเลขออเดอร์", async () => {
  await seed({ dueAt: at("00:00:00", 1) })
  const last = await seed({ dueAt: at("23:59:59") })
  const first = await seed({ dueAt: at("00:00:00") })
  const sameTime = await seed({ dueAt: at("00:00:00") })

  const { data, meta } = await get()
  expect(ids(data.orders)).toEqual([first.id, sameTime.id, last.id])
  expect(meta.total).toBe(3)
})

it("แสดงทุกสถานะยกเว้นที่ยกเลิก", async () => {
  const statuses: OrderStatus[] = [
    "PENDING",
    "CONFIRMED",
    "IN_PRODUCTION",
    "READY",
    "COMPLETED",
    "CANCELLED",
  ]
  for (const status of statuses) await seed({ status })

  const { data } = await get()
  expect(data.orders.map(({ status }: { status: OrderStatus }) => status)).toEqual(
    statuses.slice(0, -1),
  )
})

describe("เลยกำหนด", () => {
  it("วันนี้มีออเดอร์ของวันก่อนที่ยังไม่จบ เรียงจากเก่าสุด", async () => {
    const yesterday = await seed({ dueAt: at("23:59:59", -1), status: "READY" })
    const older = await seed({ dueAt: at("10:00:00", -5), status: "PENDING" })
    await seed({ dueAt: at("10:00:00", -1), status: "COMPLETED" })
    await seed({ dueAt: at("10:00:00", -1), status: "CANCELLED" })

    const { data, meta } = await get()
    expect(data.orders).toEqual([])
    expect(ids(data.overdue)).toEqual([older.id, yesterday.id])
    expect(meta).toEqual({ total: 0, overdueTotal: 2 })
  })

  it("วันอื่นไม่มีรายการเลยกำหนด", async () => {
    await seed({ dueAt: at("10:00:00", -1) })

    for (const offset of [-2, 1]) {
      const { data, meta } = await get({ day: dayOf(offset) })
      expect(data).toEqual({ orders: [], overdue: [] })
      expect(meta).toEqual({ total: 0, overdueTotal: 0 })
    }
  })
})

it("มีทั้งรับที่ร้านและจัดส่ง ทั้งของวันนั้นและที่เลยกำหนด", async () => {
  const delivery = await seed({ ...DELIVERY, dueAt: at("09:00:00") })
  const pickup = await seed({ dueAt: at("10:00:00") })
  const lateDelivery = await seed({ ...DELIVERY, dueAt: at("09:00:00", -1) })
  const latePickup = await seed({ dueAt: at("10:00:00", -1) })

  const { data } = await get()
  expect(ids(data.orders)).toEqual([delivery.id, pickup.id])
  expect(ids(data.overdue)).toEqual([lateDelivery.id, latePickup.id])
})

it("เกิน 200 รายการส่งที่ถึงเวลาก่อน พร้อมจำนวนจริง", async () => {
  const late = await seed({ dueAt: at("13:00:00") })
  await prisma.order.createMany({
    data: Array.from({ length: 201 }, () => orderData({ dueAt: at("09:00:00") })),
  })
  await prisma.order.createMany({
    data: Array.from({ length: 201 }, () => orderData({ dueAt: at("09:00:00", -1) })),
  })

  const { data, meta } = await get()
  expect(data.orders).toHaveLength(200)
  expect(ids(data.orders)).not.toContain(late.id)
  expect(data.overdue).toHaveLength(200)
  expect(meta).toEqual({ total: 202, overdueTotal: 201 })
})

it.each([{}, { day: "2026-02-30" }, { day: "พรุ่งนี้" }])("ไม่รับ %o", async (query) => {
  await staff.agent.get(PATH).query(query).expect(400)
})

it("ครัวเปิดไม่ได้ เพราะมีเบอร์และที่อยู่", async () => {
  await kitchen.agent.get(PATH).query({ day: dayOf() }).expect(403)
})
