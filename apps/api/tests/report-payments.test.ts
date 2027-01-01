import { randomUUID } from "node:crypto"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { Prisma } from "../generated/prisma/client"
import { login, prisma, resetShop } from "./helpers/db"

const PATH = "/api/v1/reports/payments"
const DAY_MS = 24 * 60 * 60 * 1000

let manager: Awaited<ReturnType<typeof login>>
let orderId: string

beforeAll(async () => {
  manager = await login("MANAGER")
})
beforeEach(async () => {
  await resetShop()
  const order = await prisma.order.create({
    data: {
      requestId: randomUUID(),
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: new Date("2026-12-10T05:00:00Z"),
      itemsTotal: "5000.00",
      total: "5000.00",
      customerName: "สมใจ",
      createdById: manager.userId,
    },
  })
  orderId = order.id
})
afterEach(() => vi.useRealTimers())

/** เวลาเป็นเวลาไทย เช่น "2026-12-10 23:59:59.999" */
const thai = (text: string) => new Date(`${text.replace(" ", "T")}+07:00`)
const thaiToday = () => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)

const seed = (
  createdAt: Date,
  amount: string,
  data: Partial<Prisma.PaymentUncheckedCreateInput> = {},
) =>
  prisma.payment.create({
    data: {
      requestId: randomUUID(),
      orderId,
      kind: "RECEIPT",
      method: "CASH",
      status: "CONFIRMED",
      createdById: manager.userId,
      createdAt,
      amount,
      ...data,
    },
  })
const waiting = { method: "TRANSFER", status: "PENDING" } as const

const get = async (path: string, query: object) => {
  const res = await manager.agent.get(path).query(query)
  expect(res.status, JSON.stringify(res.body)).toBe(200)
  return res.body
}
const report = async (startDate: string, endDate = startDate) =>
  (await get(PATH, { startDate, endDate })).data
/** ยอดที่หน้ารายการเงินแสดงเมื่อกรองช่วงเดียวกัน */
const pageTotals = async (startDate: string, endDate = startDate, filters = {}) =>
  (await get("/api/v1/payments", { startDate, endDate, ...filters })).totals

const post = async (path: string, body: object) => {
  const res = await manager.agent.post(`/api/v1/payments${path}`).send(body)
  expect(res.status, JSON.stringify(res.body)).toBeLessThan(300)
  return res.body.data as { id: string }
}

it("ยังไม่มีรายการได้ 0 ครบทุกวันและทุกวิธี", async () => {
  const zero = { received: "0.00", refunded: "0.00", net: "0.00" }
  const noChange = { difference: "0.00", percent: null }
  expect(await report("2026-12-10", "2026-12-11")).toEqual({
    range: { startDate: "2026-12-10", endDate: "2026-12-11" },
    previousRange: { startDate: "2026-12-08", endDate: "2026-12-09", until: null },
    current: zero,
    previous: zero,
    changes: { received: noChange, refunded: noChange, net: noChange },
    methods: [
      { method: "CASH", ...zero },
      { method: "TRANSFER", ...zero },
    ],
    pending: { count: 0, amount: "0.00" },
    days: [
      { day: "2026-12-10", ...zero },
      { day: "2026-12-11", ...zero },
    ],
  })
})

describe("ตรงกับหน้ารายการเงิน", () => {
  it("รายการรอบเที่ยงคืนตามเวลาไทย คืนเงิน รอตรวจ ไม่ผ่าน และยกเลิก", async () => {
    await seed(thai("2026-12-09 23:59:59.999"), "1.00")
    await seed(thai("2026-12-10 00:00:00.000"), "10.10")
    await seed(thai("2026-12-10 23:59:59.999"), "100.20", { method: "TRANSFER" })
    await seed(thai("2026-12-11 00:00:00.000"), "1000.30")
    await seed(thai("2026-12-11 23:59:59.999"), "50.05", { kind: "REFUND", method: "TRANSFER" })
    await seed(thai("2026-12-12 00:00:00.000"), "9999.00")
    await seed(thai("2026-12-10 12:00:00.000"), "700.00", waiting)
    await seed(thai("2026-12-10 12:00:00.000"), "800.00", { ...waiting, status: "REJECTED" })
    await seed(thai("2026-12-10 12:00:00.000"), "900.00", { status: "VOIDED" })
    await seed(thai("2026-12-10 12:00:00.000"), "95.00", { kind: "REFUND", status: "VOIDED" })

    const data = await report("2026-12-10", "2026-12-11")
    expect(data.current).toEqual({ received: "1110.60", refunded: "50.05", net: "1060.55" })
    expect(data.days).toEqual([
      { day: "2026-12-10", received: "110.30", refunded: "0.00", net: "110.30" },
      { day: "2026-12-11", received: "1000.30", refunded: "50.05", net: "950.25" },
    ])
    expect(data.methods).toEqual([
      { method: "CASH", received: "1010.40", refunded: "0.00", net: "1010.40" },
      { method: "TRANSFER", received: "100.20", refunded: "50.05", net: "50.15" },
    ])
    expect(data.pending).toEqual({ count: 1, amount: "700.00" })

    expect(data.current).toMatchObject(await pageTotals("2026-12-10", "2026-12-11"))
    expect(data.previous).toMatchObject(await pageTotals("2026-12-08", "2026-12-09"))
    for (const { day, ...sums } of data.days) expect(sums).toMatchObject(await pageTotals(day))
    for (const { method, ...sums } of data.methods) {
      expect(sums).toMatchObject(await pageTotals("2026-12-10", "2026-12-11", { method }))
    }
  })

  it("รับ ตรวจสลิป คืน และยกเลิกผ่าน API จริง", async () => {
    const today = thaiToday()
    const receive = (body: object) => post("", { requestId: randomUUID(), orderId, ...body })
    const transfer = (amount: string) =>
      receive({ method: "TRANSFER", amount, slipPath: `slips/${randomUUID()}.webp` })
    const reason = "ทดสอบ"

    await receive({ method: "CASH", amount: "2500.00" })
    const wrong = await receive({ method: "CASH", amount: "300.00" })
    await post(`/${wrong.id}/void`, { reason })
    const slip = await transfer("400.00")
    await post(`/${slip.id}/confirm`, { amount: "390.50" })
    const rejected = await transfer("200.00")
    await post(`/${rejected.id}/reject`, { reason })
    await transfer("150.00")
    await post("/refunds", {
      requestId: randomUUID(),
      orderId,
      method: "CASH",
      amount: "100.25",
      reason,
    })

    const data = await report(today)
    expect(data.current).toEqual({ received: "2890.50", refunded: "100.25", net: "2790.25" })
    expect(data.pending).toEqual({ count: 1, amount: "150.00" })
    expect(data.current).toMatchObject(await pageTotals(today))
  })
})

it("บันทึกเมื่อวานแล้วตรวจวันนี้ นับเป็นของเมื่อวาน", async () => {
  const today = thaiToday()
  const yesterday = new Date(Date.parse(today) - DAY_MS).toISOString().slice(0, 10)
  const slip = await seed(thai(`${yesterday} 12:00:00`), "500.00", waiting)
  await post(`/${slip.id}/confirm`, { amount: "500.00" })

  expect((await report(yesterday)).current.received).toBe("500.00")
  expect((await report(today)).current.received).toBe("0.00")
})

it("สุทธิติดลบได้ และไม่คิดเปอร์เซ็นต์จากช่วงก่อนที่ติดลบ", async () => {
  await seed(thai("2026-12-09 12:00:00"), "80.00", { kind: "REFUND" })
  await seed(thai("2026-12-10 12:00:00"), "100.00")
  await seed(thai("2026-12-10 12:00:00"), "120.00", { kind: "REFUND" })

  const { current, changes } = await report("2026-12-10")
  expect(current).toEqual({ received: "100.00", refunded: "120.00", net: "-20.00" })
  expect(changes).toEqual({
    received: { difference: "100.00", percent: null },
    refunded: { difference: "40.00", percent: 50 },
    net: { difference: "60.00", percent: null },
  })
})

it("รวมวันนี้: ตัดช่วงก่อนที่เวลาเดียวกัน", async () => {
  const today = thaiToday()
  const now = thai(`${today} 12:00:00`)
  vi.useFakeTimers({ toFake: ["Date"], now })
  await seed(new Date(now.getTime() - DAY_MS - 1), "10.00")
  await seed(new Date(now.getTime() - DAY_MS), "100.00")

  expect((await report(today)).previous.received).toBe("10.00")
})

it("ช่วงยาวยังเป็นรายวัน และไม่ส่งข้อมูลของลูกค้า", async () => {
  await seed(thai("2026-12-10 12:00:00"), "10.00")
  const data = await report("2026-01-01", "2026-12-31")
  expect(data.days).toHaveLength(365)
  expect(JSON.stringify(data)).not.toContain("สมใจ")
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
