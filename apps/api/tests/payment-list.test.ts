import { randomUUID } from "node:crypto"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { Prisma } from "../generated/prisma/client"
import { storageBucket } from "../src/lib/image-storage"
import { login, prisma, resetShop } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Body = Record<string, unknown>
type Row = { id: string; status: string; order: Body }

const PATH = "/api/v1/payments"
const storage = Object.getPrototypeOf(storageBucket("order-files")) as ReturnType<
  typeof storageBucket
>
const signedUrl = (path: string) => `https://storage.test/${path}?token=secret-token`

let staff: Session
let manager: Session

beforeAll(async () => {
  staff = await login("STAFF")
  manager = await login("MANAGER")
})
beforeEach(async () => {
  await resetShop()
  vi.spyOn(storage, "createSignedUrls").mockImplementation(async (paths) => ({
    data: paths.map((path) => ({
      path,
      error: null,
      signedURL: signedUrl(path),
      signedUrl: signedUrl(path),
    })),
    error: null,
  }))
})
afterEach(() => vi.restoreAllMocks())

const seedOrder = (data: Partial<Prisma.OrderUncheckedCreateInput> = {}) =>
  prisma.order.create({
    data: {
      requestId: randomUUID(),
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: new Date("2027-01-15T09:00:00Z"),
      itemsTotal: data.total ?? "1430.00",
      total: "1430.00",
      createdById: staff.userId,
      ...data,
    },
  })

/** ใส่ลงฐานข้อมูลตรง ๆ เพื่อกำหนดเวลาและสถานะได้ทุกแบบ ยอดของออเดอร์จึงไม่เปลี่ยนตาม */
const seedPayment = (orderId: string, data: Partial<Prisma.PaymentUncheckedCreateInput> = {}) =>
  prisma.payment.create({
    data: {
      requestId: randomUUID(),
      orderId,
      kind: "RECEIPT",
      method: "CASH",
      status: "CONFIRMED",
      amount: "100.00",
      createdById: staff.userId,
      ...data,
    },
  })
const waiting = { method: "TRANSFER", status: "PENDING" } as const
const slip = () => `slips/${randomUUID()}.webp`

const list = async (query: Body = {}, session = staff) =>
  (await session.agent.get(PATH).query(query).expect(200)).body as {
    data: Row[]
    meta: Body
    totals: { received: string; refunded: string }
  }
const idsOf = async (query: Body = {}) => (await list(query)).data.map(({ id }) => id)
const pendingCount = async () =>
  (await staff.agent.get(`${PATH}/counts`).expect(200)).body.data.pending
const post = async (path: string, body: Body) => {
  const res = await manager.agent.post(`${PATH}${path}`).send(body)
  expect(res.status, JSON.stringify(res.body)).toBeLessThan(300)
  return res.body.data as { id: string }
}

describe("GET /payments", () => {
  it("ยังไม่มีรายการได้ยอดรวม 0", async () => {
    expect(await list()).toEqual({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      totals: { received: "0.00", refunded: "0.00" },
    })
  })

  it("ส่งเฉพาะที่ตารางใช้ ไม่มีเบอร์ สลิป และเหตุผล", async () => {
    const order = await seedOrder({ customerName: "สมใจ", customerPhone: "0812345678" })
    const payment = await seedPayment(order.id, { ...waiting, slipPath: slip(), reason: "ลับ" })

    expect((await list()).data).toEqual([
      {
        id: payment.id,
        kind: "RECEIPT",
        method: "TRANSFER",
        status: "PENDING",
        amount: "100.00",
        createdAt: payment.createdAt.toISOString(),
        canCheck: true,
        order: { id: order.id, number: order.number, customerName: "สมใจ" },
      },
    ])
  })

  it("ลูกค้าหน้าร้านและลูกค้าที่ถูกลบไม่มีชื่อ เหมือนรายการออเดอร์", async () => {
    const customer = await prisma.customer.create({ data: { name: "สมใจ", phone: "0812345678" } })
    const walkIn = await seedOrder()
    const erased = await seedOrder({
      customerId: customer.id,
      customerName: "สมใจ",
      status: "COMPLETED",
    })
    await seedPayment(walkIn.id)
    await seedPayment(erased.id)
    await manager.agent
      .delete(`/api/v1/customers/${customer.id}`)
      .send({ shownOrderIds: [erased.id] })
      .expect(204)

    const { data } = await list()
    expect(data.map(({ order }) => order.customerName)).toEqual([null, null])
  })

  it("ทั้งหมดเรียงใหม่สุดก่อน รอตรวจสลิปเรียงเก่าสุดก่อน และเวลาเท่ากันไม่ซ้ำข้ามหน้า", async () => {
    const { id } = await seedOrder()
    const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 0, minute))
    const old = await seedPayment(id, { ...waiting, createdAt: at(0) })
    const same = [
      await seedPayment(id, { ...waiting, createdAt: at(1) }),
      await seedPayment(id, { ...waiting, createdAt: at(1) }),
      await seedPayment(id, { ...waiting, createdAt: at(1) }),
    ]
      .map((payment) => payment.id)
      .sort()
    const cash = await seedPayment(id, { createdAt: at(2) })

    const pages = async (query: Body) => {
      const ids = []
      for (const page of [1, 2, 3]) ids.push(...(await idsOf({ ...query, page, limit: 2 })))
      return ids
    }
    expect(await pages({})).toEqual([cash.id, ...same.toReversed(), old.id])
    expect(await pages({ view: "pending" })).toEqual([old.id, ...same])
    expect((await list({ limit: 2 })).meta).toEqual({ page: 1, limit: 2, total: 5, totalPages: 3 })
  })

  it("กรองประเภทและวิธีพร้อมกันได้ และยอดรวมเป็นของผลที่กรองทุกหน้า", async () => {
    const { id } = await seedOrder()
    await seedPayment(id, { amount: "0.10" })
    await seedPayment(id, { amount: "0.20" })
    const transfer = await seedPayment(id, { method: "TRANSFER", amount: "50.00" })
    const refund = await seedPayment(id, { kind: "REFUND", method: "TRANSFER", amount: "7.25" })

    expect((await list({ limit: 1 })).totals).toEqual({ received: "50.30", refunded: "7.25" })
    expect((await list({ method: "CASH", limit: 1, page: 2 })).totals).toEqual({
      received: "0.30",
      refunded: "0.00",
    })
    expect(await idsOf({ kind: "REFUND" })).toEqual([refund.id])
    expect(await idsOf({ kind: "RECEIPT", method: "TRANSFER" })).toEqual([transfer.id])
    expect((await list({ kind: "REFUND" })).totals).toEqual({ received: "0.00", refunded: "7.25" })
  })

  it("ช่วงวันที่ดูเวลาที่บันทึกตามวันของไทย รวมวันสุดท้ายทั้งวัน ไม่ดูเวลาที่ตรวจ", async () => {
    const { id } = await seedOrder()
    const at = (time: string) =>
      seedPayment(id, { createdAt: new Date(time), checkedAt: new Date("2026-12-25T05:00:00Z") })
    await at("2026-12-09T23:59:59.999+07:00")
    const first = await at("2026-12-10T00:00:00+07:00")
    const last = await at("2026-12-11T23:59:59.999+07:00")
    await at("2026-12-12T00:00:00+07:00")

    const result = await list({ startDate: "2026-12-10", endDate: "2026-12-11" })
    expect(result.data.map((row) => row.id)).toEqual([last.id, first.id])
    expect(result.totals.received).toBe("200.00")
    expect(await idsOf({ startDate: "2026-12-25", endDate: "2026-12-25" })).toEqual([])
  })

  it.each<Body>([
    { view: "outstanding" },
    { kind: "DEPOSIT" },
    { method: "CARD" },
    { startDate: "2026-12-01" },
    { startDate: "2026-12-02", endDate: "2026-12-01" },
    { startDate: "2026-12-01T00:00:00Z", endDate: "2026-12-02" },
    { limit: 101 },
    { page: 0 },
  ])("%o ตอบ 400", async (query) => {
    await staff.agent.get(PATH).query(query).expect(400)
  })
})

it("ยอดรวมที่ไม่กรองตรงกับผลรวมของออเดอร์ นับเฉพาะรายการที่ยืนยันแล้ว", async () => {
  const first = await seedOrder()
  const second = await seedOrder()
  const cash = (orderId: string, amount: string, extra: Body = {}) => ({
    requestId: randomUUID(),
    orderId,
    method: "CASH",
    amount,
    ...extra,
  })
  const transfer = (orderId: string, amount: string) =>
    cash(orderId, amount, { method: "TRANSFER", slipPath: slip(), reason: "ผู้จัดการอนุญาต" })
  const reason = { reason: "ผิดรายการ" }

  await post("", cash(first.id, "715.10"))
  const differs = await post("", transfer(first.id, "300"))
  await post(`/${differs.id}/confirm`, { amount: "299.95" })
  const rejected = await post("", transfer(first.id, "50"))
  await post(`/${rejected.id}/reject`, reason)
  await post("", transfer(first.id, "33.33"))

  const voided = await post("", cash(second.id, "800"))
  await post(`/${voided.id}/void`, reason)
  await post("", cash(second.id, "1000"))
  await post("/refunds", cash(second.id, "120.45", reason))
  const wrongRefund = await post("/refunds", cash(second.id, "60", reason))
  await post(`/${wrongRefund.id}/void`, reason)
  await prisma.order.update({ where: { id: second.id }, data: { status: "CANCELLED" } })

  const { data, totals } = await list({ limit: 100 })
  const { _sum } = await prisma.order.aggregate({
    _sum: { receivedAmount: true, refundedAmount: true },
  })
  expect(totals).toEqual({
    received: _sum.receivedAmount!.toFixed(2),
    refunded: _sum.refundedAmount!.toFixed(2),
  })
  expect(totals).toEqual({ received: "2015.05", refunded: "120.45" })
  expect(data.map(({ status }) => status).sort()).toEqual([
    "CONFIRMED",
    "CONFIRMED",
    "CONFIRMED",
    "CONFIRMED",
    "PENDING",
    "REJECTED",
    "VOIDED",
    "VOIDED",
  ])
  expect(await pendingCount()).toBe(1)
  expect((await list({ view: "pending" })).totals).toEqual({ received: "0.00", refunded: "0.00" })
})

it("จำนวนรอตรวจตรงกับรายการ และตรวจแล้วลดลง", async () => {
  expect(await pendingCount()).toBe(0)
  const { id } = await seedOrder()
  const payment = await seedPayment(id, waiting)
  await seedPayment(id, waiting)
  await seedPayment(id)

  expect(await pendingCount()).toBe(2)
  expect((await list({ view: "pending" })).meta.total).toBe(2)
  await post(`/${payment.id}/confirm`, { amount: "100" })
  expect(await pendingCount()).toBe(1)
  expect((await list({ view: "pending" })).meta.total).toBe(1)
})

describe("GET /payments/:id", () => {
  it("ส่งเฉพาะที่ใช้ตรวจสลิป พร้อมลิงก์ใหม่และยอดค้างตอนนี้", async () => {
    const order = await seedOrder({ customerName: "สมใจ", customerPhone: "0812345678" })
    const slipPath = slip()
    const payment = await seedPayment(order.id, { ...waiting, slipPath, amount: "715.00" })
    await post("", {
      requestId: randomUUID(),
      orderId: order.id,
      method: "CASH",
      amount: "15.50",
      reason: "ลูกค้าประจำ",
    })

    const res = await staff.agent.get(`${PATH}/${payment.id}`).expect(200)
    expect(res.body.data).toEqual({
      id: payment.id,
      status: "PENDING",
      amount: "715.00",
      slip: {
        url: signedUrl(slipPath),
        smallUrl: signedUrl(slipPath.replace(".webp", "-sm.webp")),
      },
      actions: ["CONFIRM", "REJECT"],
      order: { id: order.id, number: order.number, outstanding: "1414.50" },
    })
  })

  it("รายการที่คนอื่นตรวจไปแล้วยังเปิดได้ แต่ตรวจซ้ำไม่ได้", async () => {
    const { id } = await seedOrder()
    const payment = await seedPayment(id, { ...waiting, slipPath: slip() })
    await post(`/${payment.id}/reject`, { reason: "ไม่พบเงินเข้า" })

    const { data } = (await staff.agent.get(`${PATH}/${payment.id}`).expect(200)).body
    expect(data).toMatchObject({ status: "REJECTED", actions: [] })
  })

  it("storage ล่ม ยังเปิดได้โดยไม่มีรูป และ log ไม่มีลิงก์หรือตำแหน่งสลิป", async () => {
    const { id } = await seedOrder()
    const payment = await seedPayment(id, { ...waiting, slipPath: slip() })
    vi.spyOn(storage, "createSignedUrls").mockRejectedValue(new Error("storage ล่ม"))
    const log = vi.spyOn(console, "error").mockImplementation(() => {})

    const { data } = (await staff.agent.get(`${PATH}/${payment.id}`).expect(200)).body
    expect(data.slip).toEqual({ url: null, smallUrl: null })
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/http|slips\//)
  })

  it("ไม่พบรายการตอบ 404 และ id ที่ไม่ใช่ uuid ตอบ 400", async () => {
    await staff.agent.get(`${PATH}/${randomUUID()}`).expect(404)
    await staff.agent.get(`${PATH}/abc`).expect(400)
  })
})

it("ครัวดูรายการ จำนวน และสลิปไม่ได้", async () => {
  const kitchen = await login("KITCHEN")
  const { id } = await seedOrder()
  const payment = await seedPayment(id, { ...waiting, slipPath: slip() })
  for (const path of ["", "/counts", `/${payment.id}`]) {
    await kitchen.agent.get(`${PATH}${path}`).expect(403)
  }
})
