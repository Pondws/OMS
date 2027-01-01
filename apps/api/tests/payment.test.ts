import { randomUUID } from "node:crypto"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { Prisma } from "../generated/prisma/client"
import { storageBucket } from "../src/lib/image-storage"
import { login, prisma, resetShop, waitUntilBlocked } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Body = Record<string, unknown>
type Answer = { status: number; body: { data: Body; message: string; errors?: Body[] } }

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

/** ยอดรวม 1,430 มัดจำขั้นต่ำ 715 */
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

const slip = () => `slips/${randomUUID()}.webp`
const cash = (orderId: string, amount = "715.00", extra: Body = {}) => ({
  requestId: randomUUID(),
  orderId,
  method: "CASH",
  amount,
  ...extra,
})
const transfer = (orderId: string, amount = "715.00", extra: Body = {}) => ({
  ...cash(orderId, amount),
  method: "TRANSFER",
  slipPath: slip(),
  ...extra,
})
const refund = (orderId: string, amount: string, extra: Body = {}) =>
  cash(orderId, amount, { reason: "ลูกค้ายกเลิก", ...extra })

const post = async (path: string, body: Body, session = manager) =>
  (await session.agent.post(`${PATH}${path}`).send(body)) as Answer
const ok = async (path: string, body: Body, session = manager) => {
  const res = await post(path, body, session)
  expect(res.status, JSON.stringify(res.body)).toBeLessThan(300)
  return res.body.data as { id: string; status: string; amount: string }
}
const receive = (body: Body, session = staff) => ok("", body, session)

const detail = async (id: string, session = manager) =>
  (await session.agent.get(`/api/v1/orders/${id}`).expect(200)).body.data
const moneyOf = async (id: string) => {
  const { paymentStatus, netReceived, outstanding, amountToReturn } = (await detail(id)).money
  return [paymentStatus, netReceived, outstanding, amountToReturn]
}
const notesOf = (paymentId: string) =>
  prisma.orderActivity
    .findMany({ where: { paymentId }, orderBy: { createdAt: "asc" } })
    .then((rows) => rows.map(({ type, note }) => [type, note]))

/** ยอดที่เก็บในออเดอร์ต้องตรงกับผลรวมของรายการเสมอ */
const expectLedgerMatches = async (orderId: string) => {
  const { payments, receivedAmount, refundedAmount } = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { payments: { where: { status: "CONFIRMED" } } },
  })
  const sum = (kind: "RECEIPT" | "REFUND") =>
    payments.filter((p) => p.kind === kind).reduce((total, p) => total + Number(p.amount) * 100, 0)
  expect([Number(receivedAmount) * 100, Number(refundedAmount) * 100]).toEqual([
    sum("RECEIPT"),
    sum("REFUND"),
  ])
}

/** ส่งทุกคำขอให้ไปรอล็อกของออเดอร์พร้อมกัน แล้วค่อยปล่อย */
const raceOn = async (orderId: string, sends: (() => Promise<Answer>)[]) => {
  let sent: Promise<Answer>[] = []
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${orderId}::uuid FOR UPDATE`
    sent = sends.map((send) => send())
    await waitUntilBlocked(sends.length)
  })
  return Promise.all(sent)
}
const statusesOf = (answers: Answer[]) => answers.map(({ status }) => status).sort()

it("มัดจำด้วยสลิป ตรวจ แล้วรับส่วนที่เหลือเป็นเงินสด สถานะเงินถูกทุกขั้น", async () => {
  const { id, updatedAt } = await seedOrder()
  expect(await moneyOf(id)).toEqual(["UNPAID", "0.00", "1430.00", "0.00"])

  const deposit = await receive(transfer(id))
  expect(deposit).toEqual({
    id: expect.any(String),
    orderId: id,
    kind: "RECEIPT",
    method: "TRANSFER",
    status: "PENDING",
    amount: "715.00",
  })
  expect(await moneyOf(id)).toEqual(["UNPAID", "0.00", "1430.00", "0.00"])

  await ok(`/${deposit.id}/confirm`, { amount: "715" }, staff)
  expect(await moneyOf(id)).toEqual(["PARTIAL", "715.00", "715.00", "0.00"])

  await receive(cash(id, "715"))
  expect(await moneyOf(id)).toEqual(["PAID", "1430.00", "0.00", "0.00"])

  await expectLedgerMatches(id)
  expect((await prisma.order.findUniqueOrThrow({ where: { id } })).updatedAt).toEqual(updatedAt)
})

describe("รายละเอียดออเดอร์", () => {
  it("ส่งรายการเงิน ลิงก์สลิป ผู้ทำ และสิ่งที่ผู้ใช้คนนี้ทำได้", async () => {
    const { id } = await seedOrder()
    const body = transfer(id)
    const { id: paymentId } = await receive(body)

    const { payments, money, activities } = await detail(id, staff)
    expect(payments).toEqual([
      {
        id: paymentId,
        kind: "RECEIPT",
        method: "TRANSFER",
        status: "PENDING",
        amount: "715.00",
        reason: null,
        createdAt: expect.any(String),
        createdBy: { id: staff.userId, name: "ผู้ทดสอบ" },
        checkedAt: null,
        checkedBy: null,
        slip: {
          url: signedUrl(body.slipPath),
          smallUrl: signedUrl(body.slipPath.replace(".webp", "-sm.webp")),
        },
        actions: ["CONFIRM", "REJECT"],
      },
    ])
    expect(money).toMatchObject({
      pendingAmount: "715.00",
      receivable: "715.00",
      depositShortfall: "0.00",
      actions: ["RECEIVE"],
    })
    expect(activities[0]).toMatchObject({
      type: "PAYMENT_RECEIVED",
      payment: { id: paymentId, kind: "RECEIPT", method: "TRANSFER", amount: "715.00" },
    })

    const forManager = await detail(id)
    expect(forManager.payments[0].actions).toEqual(["CONFIRM", "REJECT", "VOID"])
    expect(forManager.money.actions).toEqual(["RECEIVE", "RECEIVE_BELOW_DEPOSIT"])
  })

  it("storage ล่ม ยังเห็นรายการเงิน และ log ไม่มีลิงก์หรือตำแหน่งสลิป", async () => {
    const { id } = await seedOrder()
    await receive(transfer(id))
    vi.spyOn(storage, "createSignedUrls").mockRejectedValue(new Error("storage ล่ม"))
    const log = vi.spyOn(console, "error").mockImplementation(() => {})

    expect((await detail(id)).payments[0].slip).toEqual({ url: null, smallUrl: null })
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/http|slips\//)
  })
})

describe("POST /payments", () => {
  it.each<[string, Body]>([
    ["ยอดเป็น 0", { amount: "0.00" }],
    ["ยอดติดลบ", { amount: "-1" }],
    ["ยอดเป็นตัวเลข", { amount: 715 }],
    ["ทศนิยมเกิน 2 ตำแหน่ง", { amount: "1.001" }],
    ["ไม่มีสลิป", { slipPath: undefined }],
    ["สลิปจากโฟลเดอร์อื่น", { slipPath: `references/${randomUUID()}.webp` }],
    ["สลิปเป็นลิงก์", { slipPath: signedUrl(slip()) }],
    ["สลิปไฟล์ย่อ", { slipPath: slip().replace(".webp", "-sm.webp") }],
    ["เงินสดมีสลิป", { method: "CASH" }],
    ["ส่งสถานะมาเอง", { status: "CONFIRMED" }],
    ["ไม่มี requestId", { requestId: undefined }],
  ])("%s ตอบ 400", async (_label, override) => {
    const { id } = await seedOrder()
    expect((await post("", transfer(id, "715", override))).status).toBe(400)
    expect(await prisma.payment.count()).toBe(0)
  })

  it("ไม่พบออเดอร์ตอบ 404", async () => {
    expect((await post("", cash(randomUUID()))).status).toBe(404)
  })

  it("รับได้ไม่เกินยอดค้างหักรายการที่รอตรวจ สลิปที่ไม่ผ่านไม่กันยอด", async () => {
    const { id } = await seedOrder()
    const { id: waiting } = await receive(transfer(id, "1000"))

    const over = await post("", cash(id, "430.01"))
    expect(over.status).toBe(409)
    expect(over.body.errors).toEqual([
      { field: "amount", message: expect.stringContaining("฿430.00") },
    ])

    await ok(`/${waiting}/reject`, { reason: "ยอดไม่เข้า" }, staff)
    await receive(cash(id, "1430"))
    expect((await post("", cash(id, "0.01"))).status).toBe(409)
    await expectLedgerMatches(id)
  })

  it("ออเดอร์ที่ยกเลิกแล้วรับเงินไม่ได้ ส่วนออเดอร์ที่สำเร็จแล้วรับยอดค้างได้", async () => {
    const cancelled = await seedOrder({ status: "CANCELLED" })
    const completed = await seedOrder({ status: "COMPLETED" })
    expect((await post("", cash(cancelled.id))).status).toBe(409)
    await receive(cash(completed.id))
  })

  it("สลิปเดียวกันใช้สองรายการไม่ได้", async () => {
    const [first, second] = [await seedOrder(), await seedOrder()]
    const slipPath = slip()
    await receive(transfer(first.id, "715", { slipPath }))
    expect((await post("", transfer(second.id, "715", { slipPath }))).status).toBe(409)
    expect(await prisma.payment.count()).toBe(1)
  })

  it("ต่ำกว่ามัดจำ พนักงานได้ 403 ผู้จัดการต้องมีเหตุผล และเหตุผลอยู่ในประวัติ", async () => {
    const { id } = await seedOrder()
    expect((await post("", cash(id, "714.99", { reason: "ขอผ่อน" }), staff)).status).toBe(403)

    const noReason = await post("", cash(id, "714.99", { reason: "  " }))
    expect(noReason.status).toBe(400)
    expect(noReason.body.errors?.[0].field).toBe("reason")

    const saved = await ok("", cash(id, "300", { reason: "ลูกค้าประจำ" }))
    expect(await notesOf(saved.id)).toEqual([["PAYMENT_RECEIVED", "ลูกค้าประจำ"]])

    // รับต่อจนครบมัดจำแล้ว ยอดถัดไปเท่าไรก็ได้
    await receive(cash(id, "415"))
    await receive(cash(id, "1"))
  })

  it("ยืนยันออเดอร์แล้วรับยอดเท่าไรก็ได้ และยอดต่ำกว่า ฿500 ไม่มีมัดจำ", async () => {
    await receive(cash((await seedOrder({ status: "CONFIRMED" })).id, "1"))
    await receive(cash((await seedOrder({ total: "499.99" })).id, "1"))
  })
})

describe("ส่ง requestId เดิมซ้ำ", () => {
  it("ได้รายการเดิมด้วย 200 แม้ครั้งแรกใช้ยอดค้างหมดแล้ว", async () => {
    const { id } = await seedOrder()
    const body = cash(id, "1430")
    const first = await post("", body, staff)
    const again = await post("", body, staff)

    expect([first.status, again.status]).toEqual([201, 200])
    expect(again.body).toEqual(first.body)
    expect(await moneyOf(id)).toEqual(["PAID", "1430.00", "0.00", "0.00"])
    expect(await prisma.orderActivity.count()).toBe(1)
  })

  it.each(["715", "1430"])("ส่งยอด %s พร้อมกันสองครั้ง รับเงินครั้งเดียว", async (amount) => {
    const { id } = await seedOrder()
    const body = cash(id, amount)
    const answers = await raceOn(id, [() => post("", body, staff), () => post("", body, staff)])

    expect(statusesOf(answers)).toEqual([200, 201])
    expect(answers[0].body).toEqual(answers[1].body)
    expect(await prisma.payment.count()).toBe(1)
    await expectLedgerMatches(id)
  })

  it("คืนเงินทั้งหมดซ้ำพร้อมกัน คืนครั้งเดียว", async () => {
    const { id } = await seedOrder()
    await receive(cash(id))
    const body = refund(id, "715")
    const answers = await raceOn(id, [() => post("/refunds", body), () => post("/refunds", body)])

    expect(statusesOf(answers)).toEqual([200, 201])
    expect(await moneyOf(id)).toEqual(["REFUNDED", "0.00", "1430.00", "0.00"])
    await expectLedgerMatches(id)
  })

  it("requestId ของรายการอื่นตอบ 409 ไม่ใช่บอกว่าสำเร็จ", async () => {
    const [first, second] = [await seedOrder(), await seedOrder()]
    const body = cash(first.id)
    await receive(body)
    expect((await post("", { ...body, orderId: second.id })).status).toBe(409)
    expect((await post("/refunds", { ...body, reason: "ก" })).status).toBe(409)
    expect(await prisma.payment.count()).toBe(1)
  })
})

describe("คำขอต่างกันที่มาพร้อมกัน", () => {
  it("รับเงินสองคนรวมกันไม่เกินยอดค้าง", async () => {
    const { id } = await seedOrder()
    const answers = await raceOn(id, [
      () => post("", cash(id, "1000"), staff),
      () => post("", transfer(id, "1000"), manager),
    ])
    expect(statusesOf(answers)).toEqual([201, 409])
    expect(await prisma.payment.count()).toBe(1)
    await expectLedgerMatches(id)
  })

  it("ส่งพร้อมกันโดยไม่มีใครจัดคิวให้ ก็ไม่เกินยอดค้าง", async () => {
    const { id } = await seedOrder({ status: "CONFIRMED" })
    const answers = await Promise.all(
      Array.from({ length: 8 }, () => post("", cash(id, "400"), staff)),
    )
    expect(statusesOf(answers)).toEqual([201, 201, 201, 409, 409, 409, 409, 409])
    await expectLedgerMatches(id)
  })

  it.each(["รับเงินของอีกออเดอร์", "สร้างออเดอร์พร้อมเงิน"])(
    "สลิปเดียวกันส่งพร้อมกับ%s ใช้ได้รายการเดียว",
    async (other) => {
      const [first, second] = [await seedOrder(), await seedOrder()]
      const slipPath = slip()
      const payment = { method: "TRANSFER", amount: "715", slipPath }
      const createOrder = async () =>
        (await staff.agent.post("/api/v1/orders").send({
          requestId: randomUUID(),
          channel: "LINE",
          fulfillment: "PICKUP",
          dueAt: "2099-01-20T16:00:00+07:00",
          items: [{ type: "CUSTOM", name: "เค้ก", unitPrice: "1430.00", quantity: 1 }],
          payment,
        })) as Answer
      let sent: Promise<Answer>[] = []
      await prisma.$transaction(async (tx) => {
        // อ่านได้แต่เพิ่มแถวไม่ได้ ถ้าไม่มีล็อกของสลิป ทั้งสองคำขอจะตรวจผ่านแล้วมารอตรงนี้
        await tx.$executeRaw`LOCK TABLE payment IN SHARE MODE`
        sent = [
          post("", transfer(first.id, "715", { slipPath })),
          other === "สร้างออเดอร์พร้อมเงิน"
            ? createOrder()
            : post("", transfer(second.id, "715", { slipPath })),
        ]
        await waitUntilBlocked(2)
      })
      expect(statusesOf(await Promise.all(sent))).toEqual([201, 409])
      expect(await prisma.payment.count()).toBe(1)
    },
  )

  it("คืนเงินสองคนรวมกันไม่เกินที่รับไว้", async () => {
    const { id } = await seedOrder()
    await receive(cash(id))
    const answers = await raceOn(id, [
      () => post("/refunds", refund(id, "500")),
      () => post("/refunds", refund(id, "500")),
    ])
    expect(statusesOf(answers)).toEqual([201, 409])
    await expectLedgerMatches(id)
  })

  it("คืนเงินพร้อมกับยกเลิกรายการรับ รับสุทธิไม่ติดลบ", async () => {
    const { id } = await seedOrder()
    const { id: paymentId } = await receive(cash(id))
    const answers = await raceOn(id, [
      () => post("/refunds", refund(id, "715")),
      () => post(`/${paymentId}/void`, { reason: "บันทึกผิด" }),
    ])
    expect(statusesOf(answers).filter((status) => status >= 400)).toEqual([409])
    expect((await moneyOf(id))[1]).toBe("0.00")
    await expectLedgerMatches(id)
  })

  it("ตรวจสลิปเดียวกันสองคน นับเงินครั้งเดียว", async () => {
    const { id } = await seedOrder()
    const { id: paymentId } = await receive(transfer(id))
    const confirm = () => post(`/${paymentId}/confirm`, { amount: "715" })
    const answers = await raceOn(id, [
      confirm,
      confirm,
      () => post(`/${paymentId}/reject`, { reason: "ยอดไม่เข้า" }),
    ])
    expect(statusesOf(answers)).toEqual([200, 409, 409])
    await expectLedgerMatches(id)
  })

  it("รับเงินพร้อมกับลบลูกค้า สำเร็จทั้งคู่โดยไม่รอกันเป็นวง", async () => {
    const customer = await prisma.customer.create({ data: { name: "สมใจ", phone: "0812345678" } })
    const { id } = await seedOrder({ customerId: customer.id, status: "COMPLETED" })
    let sent: Promise<number[]> | undefined
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${id}::uuid FOR UPDATE`
      const paid = post("", cash(id))
      await waitUntilBlocked(1)
      const erased = Promise.resolve(
        manager.agent.delete(`/api/v1/customers/${customer.id}`).send({ shownOrderIds: [id] }),
      )
      await waitUntilBlocked(2)
      sent = Promise.all([paid.then((r) => r.status), erased.then((r) => r.status)])
    })
    expect(await sent).toEqual([201, 204])
  })
})

describe("ตรวจสลิป", () => {
  it("ยอดที่ได้รับจริงต่างจากที่บันทึก ใช้ยอดจริง และยอดเดิมอยู่ในประวัติ", async () => {
    const { id } = await seedOrder()
    const { id: paymentId } = await receive(transfer(id))
    await ok(`/${paymentId}/confirm`, { amount: "700.50" }, staff)

    expect(await moneyOf(id)).toEqual(["PARTIAL", "700.50", "729.50", "0.00"])
    expect(await notesOf(paymentId)).toEqual([
      ["PAYMENT_RECEIVED", null],
      ["PAYMENT_CONFIRMED", "ยอดที่บันทึกไว้ ฿715.00 ได้รับจริง ฿700.50"],
    ])
    expect(await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } })).toMatchObject({
      status: "CONFIRMED",
      checkedById: staff.userId,
      checkedAt: expect.any(Date),
    })
  })

  it("เงินเข้าเกินยอดค้างก็ยืนยันได้ แล้วแสดงยอดที่ต้องคืน", async () => {
    const { id } = await seedOrder()
    const { id: paymentId } = await receive(transfer(id, "1430"))
    await ok(`/${paymentId}/confirm`, { amount: "1500" }, staff)
    expect(await moneyOf(id)).toEqual(["PAID", "1500.00", "0.00", "70.00"])
    await ok("/refunds", refund(id, "70", { method: "TRANSFER" }))
    expect(await moneyOf(id)).toEqual(["PAID", "1430.00", "0.00", "0.00"])
  })

  it("ไม่ผ่านต้องมีเหตุผล และไม่นับเงิน", async () => {
    const { id } = await seedOrder()
    const { id: paymentId } = await receive(transfer(id))
    expect((await post(`/${paymentId}/reject`, { reason: " " })).status).toBe(400)
    await ok(`/${paymentId}/reject`, { reason: "ยอดไม่เข้า" }, staff)

    expect((await moneyOf(id))[1]).toBe("0.00")
    expect(await notesOf(paymentId)).toContainEqual(["PAYMENT_REJECTED", "ยอดไม่เข้า"])
    expect((await detail(id)).payments[0]).toMatchObject({
      status: "REJECTED",
      reason: "ยอดไม่เข้า",
      checkedBy: { id: staff.userId },
      actions: [],
    })
  })

  it("ยอดรับรวมเกินที่ฐานข้อมูลเก็บได้ตอบ 400 และรายการยังรอตรวจ", async () => {
    const { id } = await seedOrder()
    await receive(cash(id))
    const { id: paymentId } = await receive(transfer(id))
    const res = await post(`/${paymentId}/confirm`, { amount: "9999999999.99" })
    expect(res.status).toBe(400)
    expect((await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } })).status).toBe(
      "PENDING",
    )
  })

  it("ออเดอร์ที่ยกเลิกแล้วยังตรวจสลิปและคืนเงินได้", async () => {
    const { id } = await seedOrder()
    const { id: paymentId } = await receive(transfer(id))
    await prisma.order.update({ where: { id }, data: { status: "CANCELLED" } })

    await ok(`/${paymentId}/confirm`, { amount: "715" }, staff)
    expect(await moneyOf(id)).toEqual(["PARTIAL", "715.00", "0.00", "715.00"])
    expect((await detail(id)).money.actions).toEqual(["REFUND"])
    await ok("/refunds", refund(id, "715"))
    expect(await moneyOf(id)).toEqual(["REFUNDED", "0.00", "0.00", "0.00"])
  })

  it("รายการที่ตรวจหรือยกเลิกไปแล้ว ทำอะไรต่อไม่ได้", async () => {
    const { id } = await seedOrder()
    const states = {
      confirmed: await receive(transfer(id, "715")),
      rejected: await receive(transfer(id, "300")),
      voided: await receive(transfer(id, "100")),
    }
    await ok(`/${states.confirmed.id}/confirm`, { amount: "715" })
    await ok(`/${states.rejected.id}/reject`, { reason: "ก" })
    await ok(`/${states.voided.id}/void`, { reason: "ก" })

    for (const { id: paymentId } of Object.values(states)) {
      expect((await post(`/${paymentId}/confirm`, { amount: "1" })).status).toBe(409)
      expect((await post(`/${paymentId}/reject`, { reason: "ข" })).status).toBe(409)
    }
    for (const { id: paymentId } of [states.rejected, states.voided]) {
      expect((await post(`/${paymentId}/void`, { reason: "ข" })).status).toBe(409)
    }
    expect((await moneyOf(id))[1]).toBe("715.00")
    await expectLedgerMatches(id)
  })
})

describe("คืนเงินและยกเลิกรายการ", () => {
  it("คืนบางส่วนแล้วคืนที่เหลือ เกินที่รับไว้ไม่ได้", async () => {
    const { id } = await seedOrder()
    await receive(cash(id))

    expect((await post("/refunds", refund(id, "715.01"))).status).toBe(409)
    expect((await post("/refunds", refund(id, "15", { reason: "" }))).status).toBe(400)

    const partial = await ok("/refunds", refund(id, "15", { reason: "ลดราคา" }))
    expect(await moneyOf(id)).toEqual(["PARTIAL", "700.00", "730.00", "0.00"])
    expect(await notesOf(partial.id)).toEqual([["PAYMENT_REFUNDED", "ลดราคา"]])

    await ok("/refunds", refund(id, "700"))
    expect(await moneyOf(id)).toEqual(["REFUNDED", "0.00", "1430.00", "0.00"])
    expect((await post("/refunds", refund(id, "0.01"))).status).toBe(409)
    await expectLedgerMatches(id)
  })

  it("เงินที่รอตรวจคืนไม่ได้", async () => {
    const { id } = await seedOrder()
    await receive(transfer(id))
    expect((await post("/refunds", refund(id, "1"))).status).toBe(409)
  })

  it("ยกเลิกรายการรับที่คืนไปแล้วไม่ได้ จนกว่าจะยกเลิกการคืน และเหตุผลเดิมยังอยู่ในประวัติ", async () => {
    const { id } = await seedOrder()
    const { id: receiptId } = await receive(cash(id))
    const { id: refundId } = await ok("/refunds", refund(id, "15", { reason: "ลดราคา" }))

    expect((await post(`/${receiptId}/void`, { reason: "บันทึกผิด" })).status).toBe(409)

    await ok(`/${refundId}/void`, { reason: "ยังไม่ได้โอน" })
    expect(await moneyOf(id)).toEqual(["PARTIAL", "715.00", "715.00", "0.00"])
    expect(await notesOf(refundId)).toEqual([
      ["PAYMENT_REFUNDED", "ลดราคา"],
      ["PAYMENT_VOIDED", "ยังไม่ได้โอน"],
    ])

    await ok(`/${receiptId}/void`, { reason: "บันทึกผิด" })
    expect(await moneyOf(id)).toEqual(["UNPAID", "0.00", "1430.00", "0.00"])
    await expectLedgerMatches(id)
  })

  it("ยกเลิกสลิปที่รอตรวจ ปล่อยยอดให้รับใหม่ได้", async () => {
    const { id } = await seedOrder()
    const { id: paymentId } = await receive(transfer(id, "1430"))
    await ok(`/${paymentId}/void`, { reason: "ผิดออเดอร์" })
    await receive(cash(id, "1430"))
    await expectLedgerMatches(id)
  })
})

it("บันทึกประวัติไม่ได้ เงินและยอดของออเดอร์ต้องไม่ถูกบันทึก", async () => {
  const { id } = await seedOrder()
  await prisma.$executeRaw`
    ALTER TABLE order_activity ADD CONSTRAINT test_no_payment CHECK (payment_id IS NULL)
  `
  try {
    expect((await post("", cash(id))).status).toBe(400)
  } finally {
    await prisma.$executeRaw`ALTER TABLE order_activity DROP CONSTRAINT test_no_payment`
  }
  expect(await prisma.payment.count()).toBe(0)
  expect((await moneyOf(id))[1]).toBe("0.00")
})

it("ลบลูกค้าแล้วเก็บสลิปและเหตุผลของเงินไว้ และยังคืนเงินได้", async () => {
  const customer = await prisma.customer.create({ data: { name: "สมใจ", phone: "0812345678" } })
  const { id } = await seedOrder({ customerId: customer.id, status: "CANCELLED" })
  const payment = await prisma.payment.create({
    data: {
      requestId: randomUUID(),
      orderId: id,
      kind: "RECEIPT",
      method: "TRANSFER",
      status: "PENDING",
      amount: "715.00",
      slipPath: slip(),
      createdById: staff.userId,
    },
  })
  await ok(`/${payment.id}/confirm`, { amount: "700" })
  await ok("/refunds", refund(id, "100", { reason: "คืนก่อนลบ" }))
  await manager.agent
    .delete(`/api/v1/customers/${customer.id}`)
    .send({ shownOrderIds: [id] })
    .expect(204)

  await ok("/refunds", refund(id, "600", { reason: "คืนหลังลบ" }))
  const { payments, activities } = await detail(id)
  expect(payments.map(({ reason }: Body) => reason)).toEqual(["คืนหลังลบ", "คืนก่อนลบ", null])
  expect(payments[2].slip.url).toContain("slips/")
  expect(activities.map(({ note }: Body) => note)).toEqual([
    "คืนหลังลบ",
    "คืนก่อนลบ",
    "ยอดที่บันทึกไว้ ฿715.00 ได้รับจริง ฿700.00",
  ])
})

it("พนักงานคืนเงินและยกเลิกรายการได้ 403 ส่วนครัวได้ 403 ทุกคำสั่ง", async () => {
  const kitchen = await login("KITCHEN")
  const { id } = await seedOrder()
  const { id: paymentId } = await receive(transfer(id))
  const reason = { reason: "ก" }

  expect((await post("/refunds", refund(id, "1"), staff)).status).toBe(403)
  expect((await post(`/${paymentId}/void`, reason, staff)).status).toBe(403)

  const calls: [string, Body][] = [
    ["", cash(id)],
    ["/refunds", refund(id, "1")],
    [`/${paymentId}/confirm`, { amount: "715" }],
    [`/${paymentId}/reject`, reason],
    [`/${paymentId}/void`, reason],
  ]
  for (const [path, body] of calls) expect((await post(path, body, kitchen)).status).toBe(403)
  await kitchen.agent.get(`/api/v1/orders/${id}`).expect(403)
  expect(await prisma.payment.count()).toBe(1)
})

describe("คืนเงินหลังออเดอร์สำเร็จ", () => {
  const ORDERS = "/api/v1/orders"
  const DUE_DAY = "2027-01-15"

  const complete = async (id: string) => {
    const { updatedAt } = await prisma.order.findUniqueOrThrow({ where: { id } })
    await manager.agent
      .post(`${ORDERS}/${id}/status`)
      .send({ from: "READY", to: "COMPLETED", updatedAt, reason: "ลูกค้ารับของแล้ว" })
      .expect(200)
  }
  const ready = async (received: string) => {
    const customer = await prisma.customer.create({ data: { name: "สมใจ", phone: "0812345678" } })
    const order = await seedOrder({ total: "1000", status: "READY", customerId: customer.id })
    await receive(cash(order.id, received))
    return { id: order.id, customerId: customer.id }
  }
  const get = async (path: string) => (await manager.agent.get(path).expect(200)).body.data

  /** ยอดเดียวกันต้องตรงกันทุกที่ที่แสดง */
  const shownEverywhere = async ({ id, customerId }: { id: string; customerId: string }) => {
    const [status, , outstanding] = await moneyOf(id)
    const [row] = await get(ORDERS)
    const tab = await get(`${ORDERS}?view=outstanding`)
    const filtered = await get(`${ORDERS}?paymentStatus=${status}`)
    const counts = await get(`${ORDERS}/counts`)
    const schedule = await get(`${ORDERS}/schedule?day=${DUE_DAY}`)
    const openMoney = await get(`/api/v1/customers/${customerId}/open-money`)
    const isOwed = outstanding !== "0.00"

    expect(row.paymentStatus).toBe(status)
    expect(filtered).toHaveLength(1)
    expect(tab).toHaveLength(isOwed ? 1 : 0)
    expect(counts).toMatchObject({ outstanding: isOwed ? 1 : 0, outstandingAmount: outstanding })
    expect(schedule.orders).toMatchObject([{ outstanding }])
    expect(openMoney[0]?.outstanding ?? "0.00").toBe(outstanding)
  }

  it.each([
    ["จ่ายครบแล้วคืนบางส่วน", "1000", "200", ["PAID", "800.00", "0.00", "0.00"]],
    ["จ่ายครบแล้วคืนทั้งหมด", "1000", "1000", ["REFUNDED", "0.00", "0.00", "0.00"]],
    ["ยังค้างตอนสำเร็จ", "600", null, ["PARTIAL", "600.00", "400.00", "0.00"]],
    ["ยังค้างตอนสำเร็จ แล้วคืนทั้งหมด", "600", "600", ["REFUNDED", "0.00", "400.00", "0.00"]],
  ])("%s", async (_label, received, refunded, expected) => {
    const order = await ready(received)
    await complete(order.id)
    if (refunded) await ok("/refunds", refund(order.id, refunded))

    expect(await moneyOf(order.id)).toEqual(expected)
    await shownEverywhere(order)
  })

  it("รับเกินแล้วคืนส่วนเกิน ไม่เหลือยอดค้างหรือยอดต้องคืน", async () => {
    const order = await ready("600")
    const { id: paymentId } = await receive(transfer(order.id, "400"))
    await ok(`/${paymentId}/confirm`, { amount: "600" }, staff)
    await complete(order.id)
    expect(await moneyOf(order.id)).toEqual(["PAID", "1200.00", "0.00", "200.00"])

    await ok("/refunds", refund(order.id, "200"))
    expect(await moneyOf(order.id)).toEqual(["PAID", "1000.00", "0.00", "0.00"])
    await shownEverywhere(order)
  })

  it("คืนก่อนสำเร็จยังนับเป็นยอดค้าง", async () => {
    const order = await ready("1000")
    await ok("/refunds", refund(order.id, "200"))
    await complete(order.id)
    expect(await moneyOf(order.id)).toEqual(["PARTIAL", "800.00", "200.00", "0.00"])
    await shownEverywhere(order)
  })

  it("คืนแล้วรับเงินเพิ่มไม่ได้ และยกเลิกรายการคืนแล้วยอดกลับเป็นเดิม", async () => {
    const order = await ready("1000")
    await complete(order.id)
    const { id: refundId } = await ok("/refunds", refund(order.id, "200"))

    expect((await detail(order.id)).money).toMatchObject({
      receivable: "0.00",
      actions: ["REFUND"],
    })
    expect((await post("", cash(order.id, "1"))).status).toBe(409)

    await ok(`/${refundId}/void`, { reason: "บันทึกผิด" })
    expect(await moneyOf(order.id)).toEqual(["PAID", "1000.00", "0.00", "0.00"])
  })

  it("คืนจนหมดเป็นสองครั้ง ไม่เหลือยอดค้าง และรับเงินเพิ่มไม่ได้", async () => {
    const order = await ready("1000")
    await complete(order.id)
    await ok("/refunds", refund(order.id, "400"))
    await ok("/refunds", refund(order.id, "600"))

    expect(await moneyOf(order.id)).toEqual(["REFUNDED", "0.00", "0.00", "0.00"])
    expect((await detail(order.id)).money).toMatchObject({ receivable: "0.00", actions: [] })
    await shownEverywhere(order)
  })

  it("ยังค้างตอนสำเร็จ คืนบางส่วนแล้วรับได้เท่ายอดที่ค้างเดิม", async () => {
    const order = await ready("600")
    await complete(order.id)
    await ok("/refunds", refund(order.id, "200"))
    expect((await detail(order.id)).money).toMatchObject({
      receivable: "400.00",
      actions: ["RECEIVE", "RECEIVE_BELOW_DEPOSIT", "REFUND"],
    })

    expect((await post("", cash(order.id, "400.01"))).status).toBe(409)
    await receive(cash(order.id, "400"))
    expect(await moneyOf(order.id)).toEqual(["PAID", "800.00", "0.00", "0.00"])
  })

  it("ยกเลิกรายการรับที่บันทึกผิดทำให้ยอดค้างกลับมา ต่างจากการคืนเงิน", async () => {
    const order = await ready("600")
    const { id: wrongId } = await receive(cash(order.id, "400"))
    await complete(order.id)
    await ok("/refunds", refund(order.id, "100"))
    await ok(`/${wrongId}/void`, { reason: "บันทึกผิด" })

    expect(await moneyOf(order.id)).toEqual(["PARTIAL", "500.00", "400.00", "0.00"])
    await shownEverywhere(order)
  })

  it("กล่องตรวจสลิปแสดงยอดค้างที่ไม่รวมเงินที่คืนหลังสำเร็จ", async () => {
    const order = await ready("600")
    const { id: slipId } = await receive(transfer(order.id, "400"))
    await complete(order.id)
    await ok("/refunds", refund(order.id, "200"))
    expect((await get(`${PATH}/${slipId}`)).order.outstanding).toBe("400.00")

    await ok(`/${slipId}/confirm`, { amount: "400" }, staff)
    expect(await moneyOf(order.id)).toEqual(["PAID", "800.00", "0.00", "0.00"])
  })

  it("คืนเงินที่รอล็อกอยู่ระหว่างเปลี่ยนเป็นสำเร็จ นับว่าคืนหลังสำเร็จ", async () => {
    const order = await ready("1000")
    let sent: Promise<Answer> | undefined
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${order.id}::uuid FOR UPDATE`
      sent = post("/refunds", refund(order.id, "200"))
      await waitUntilBlocked(1)
      const completedAt = new Date()
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "COMPLETED",
          activities: {
            create: {
              type: "STATUS_CHANGED",
              fromStatus: "READY",
              toStatus: "COMPLETED",
              createdById: manager.userId,
              createdAt: completedAt,
            },
          },
        },
      })
    })
    expect((await sent)?.status).toBe(201)
    expect(await moneyOf(order.id)).toEqual(["PAID", "800.00", "0.00", "0.00"])
  })
})
