import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, expect, it } from "vitest"

import { login, prisma, resetShop, waitUntilBlocked } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Body = Record<string, unknown>

let staff: Session
let manager: Session

beforeAll(async () => {
  staff = await login("STAFF")
  manager = await login("MANAGER")
})
beforeEach(resetShop)

/** ยอดรวม 1,200 มัดจำขั้นต่ำ 600 */
const orderBody = (payment?: Body, extra: Body = {}) => ({
  requestId: randomUUID(),
  channel: "LINE",
  fulfillment: "PICKUP",
  dueAt: "2099-01-20T16:00:00+07:00",
  items: [{ type: "CUSTOM", name: "เค้กวันเกิด", unitPrice: "1200.00", quantity: 1 }],
  ...(payment && { payment }),
  ...extra,
})
const cash = (amount = "600", extra: Body = {}) => ({ method: "CASH", amount, ...extra })
const post = async (body: Body, session = staff) => session.agent.post("/api/v1/orders").send(body)
const saved = () =>
  prisma.order.findFirstOrThrow({
    include: { payments: true, activities: { orderBy: { createdAt: "asc" } } },
  })

it("ออเดอร์กับเงินสดบันทึกพร้อมกัน ยอดและประวัติครบ", async () => {
  expect((await post(orderBody(cash()))).status).toBe(201)

  const { payments, activities, receivedAmount } = await saved()
  expect(receivedAmount.toFixed(2)).toBe("600.00")
  expect(payments).toEqual([
    expect.objectContaining({ method: "CASH", status: "CONFIRMED", createdById: staff.userId }),
  ])
  expect(activities.map(({ type, paymentId }) => [type, paymentId])).toEqual([
    ["CREATED", null],
    ["PAYMENT_RECEIVED", payments[0].id],
  ])
})

it("เงินโอนรอตรวจ ยังไม่นับเป็นเงินที่รับแล้ว", async () => {
  const slipPath = `slips/${randomUUID()}.webp`
  await post(orderBody({ method: "TRANSFER", amount: "1200", slipPath }))
  const { payments, receivedAmount } = await saved()
  expect(payments).toEqual([expect.objectContaining({ status: "PENDING", slipPath })])
  expect(receivedAmount.isZero()).toBe(true)
})

it("ส่งซ้ำและส่งพร้อมกัน ได้ออเดอร์เดียวและเงินรายการเดียว", async () => {
  const customer = await prisma.customer.create({ data: { name: "สมใจ", phone: "0812345678" } })
  const body = orderBody(cash("1200"), { customerId: customer.id })

  let sent: ReturnType<typeof post>[] = []
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM customer WHERE id = ${customer.id}::uuid FOR UPDATE`
    sent = [post(body), post(body)]
    await waitUntilBlocked(2)
  })
  const results = await Promise.all(sent)
  expect(results.map(({ status }) => status).sort()).toEqual([200, 201])

  expect((await post(body)).status).toBe(200)
  // แก้ฟอร์มหลังไม่รู้ผลแล้วส่งใหม่ ต้องไม่เพิ่มเงินให้ออเดอร์เดิม
  expect((await post({ ...body, payment: cash("600") })).status).toBe(200)

  expect(await prisma.order.count()).toBe(1)
  const { payments, receivedAmount } = await saved()
  expect(payments).toHaveLength(1)
  expect(receivedAmount.toFixed(2)).toBe("1200.00")
})

it.each<[string, Body, number, string | undefined]>([
  ["เกินยอดรวม", cash("1200.01"), 409, "payment.amount"],
  ["ต่ำกว่ามัดจำโดยพนักงาน", cash("599.99", { reason: "ก" }), 403, "payment.amount"],
  ["ยอดเป็น 0", cash("0"), 400, "payment.amount"],
  ["โอนโดยไม่มีสลิป", { method: "TRANSFER", amount: "600" }, 400, "payment.slipPath"],
])("เงิน%s ไม่เหลือทั้งออเดอร์และเงิน", async (_label, payment, status, field) => {
  const res = await post(orderBody(payment))
  expect(res.status).toBe(status)
  expect(res.body.errors[0].field).toBe(field)
  expect([await prisma.order.count(), await prisma.payment.count()]).toEqual([0, 0])
})

it("ผู้จัดการรับต่ำกว่ามัดจำได้เมื่อมีเหตุผล", async () => {
  const refused = await post(orderBody(cash("100")), manager)
  expect(refused.status).toBe(400)
  expect(refused.body.errors[0].field).toBe("payment.reason")

  expect((await post(orderBody(cash("100", { reason: "ลูกค้าประจำ" })), manager)).status).toBe(201)
  expect((await saved()).activities[1].note).toBe("ลูกค้าประจำ")
})

it("ไม่ส่งเงินมา คือยังไม่ชำระ", async () => {
  expect((await post(orderBody())).status).toBe(201)
  expect((await saved()).payments).toEqual([])
})
