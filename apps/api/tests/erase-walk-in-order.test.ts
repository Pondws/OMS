import { randomUUID } from "node:crypto"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { Prisma } from "../generated/prisma/client"
import { storageBucket } from "../src/lib/image-storage"
import { login, prisma, resetShop, waitUntilBlocked } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type OrderData = Partial<Prisma.OrderUncheckedCreateInput>

const PATH = "/api/v1/orders"
const ERASED_NOTE = "ล้างข้อมูลส่วนตัวของลูกค้าหน้าร้าน"

let staff: Session
let manager: Session
let kitchen: Session

const storage = Object.getPrototypeOf(storageBucket("order-files")) as ReturnType<
  typeof storageBucket
>

beforeAll(async () => {
  staff = await login("STAFF")
  manager = await login("MANAGER")
  kitchen = await login("KITCHEN")
})
beforeEach(async () => {
  await resetShop()
  vi.spyOn(storage, "createSignedUrls").mockResolvedValue({ data: [], error: null })
})
afterEach(() => {
  vi.restoreAllMocks()
})

const PERSONAL = {
  customerName: "สมใจ",
  customerPhone: "0812345678",
  recipientName: "มานี",
  recipientPhone: "0898765432",
  address: "1 ถนนสุขุมวิท",
  postalCode: "10110",
  allergyNote: "ถั่ว",
  instructions: "โทรหาสมใจ",
}
const EMPTY = Object.fromEntries(Object.keys(PERSONAL).map((key) => [key, null]))

const seedOrder = (data: OrderData = {}) =>
  prisma.order.create({
    data: {
      requestId: randomUUID(),
      status: "COMPLETED",
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: new Date("2027-01-15T09:00:00Z"),
      itemsTotal: "100.00",
      total: "100.00",
      receivedAmount: data.status === "CANCELLED" ? "0" : "100.00",
      createdById: staff.userId,
      ...PERSONAL,
      ...data,
    },
  })
const seedActivity = (orderId: string, type: "NOTE" | "STATUS_CHANGED") =>
  prisma.orderActivity.create({
    data: { orderId, type, note: "สมใจโทรมา", createdById: staff.userId },
  })
const seedPayment = (orderId: string, data: Partial<Prisma.PaymentUncheckedCreateInput> = {}) =>
  prisma.payment.create({
    data: {
      orderId,
      requestId: randomUUID(),
      kind: "RECEIPT",
      method: "TRANSFER",
      status: "CONFIRMED",
      amount: "100.00",
      slipPath: "slips/a.webp",
      createdById: staff.userId,
      ...data,
    },
  })

const snapshot = (id: string) =>
  prisma.order.findUniqueOrThrow({
    where: { id },
    include: {
      items: true,
      payments: true,
      activities: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
    },
  })
const erase = (id: string, body?: Record<string, unknown>, session = manager) =>
  session.agent.delete(`${PATH}/${id}/personal-data`).send(body)
const personalDataOf = async (id: string, session = manager) =>
  (await session.agent.get(`${PATH}/${id}`).expect(200)).body.data.personalData
const addNote = (id: string) =>
  staff.agent
    .post(`${PATH}/${id}/notes`)
    .send({ requestId: randomUUID(), note: "เบอร์ใหม่ 0811111111", customerId: null })
const editedOf = (id: string) =>
  prisma.orderActivity.findMany({ where: { orderId: id, type: "EDITED" } })

/** ปฏิเสธแล้วข้อมูลต้องอยู่ครบ และข้อความไม่มีข้อมูลส่วนตัว */
const expectRefused = async (
  id: string,
  status: number,
  message: string,
  body?: Record<string, unknown>,
  session = manager,
) => {
  const before = await snapshot(id)
  const res = await erase(id, body, session).expect(status)
  expect(res.body).toEqual({ message })
  expect(await snapshot(id)).toEqual(before)
}

describe("DELETE /orders/:id/personal-data", () => {
  it.each(["COMPLETED", "CANCELLED"] as const)(
    "ล้างออเดอร์ %s แต่เก็บยอดเงิน สลิป รายการ และเหตุผล โดยไม่แตะออเดอร์อื่น",
    async (status) => {
      const { id } = await seedOrder({
        status,
        items: {
          create: {
            type: "CUSTOM",
            name: "เค้กวันเกิด",
            details: "ครีมสด",
            cakeMessage: "สุขสันต์วันเกิดสมใจ",
            unitPrice: "100.00",
            quantity: 1,
            images: { create: { path: "references/a.webp" } },
          },
        },
      } as OrderData)
      const note = await seedActivity(id, "NOTE")
      const reason = await seedActivity(id, "STATUS_CHANGED")
      const refunded = status === "CANCELLED"
      await seedPayment(id, refunded ? { status: "REJECTED", reason: "ยอดไม่ตรง" } : {})
      const other = await seedOrder({ status })
      await seedActivity(other.id, "NOTE")
      const [before, otherBefore] = [await snapshot(id), await snapshot(other.id)]

      await erase(id).expect(204)

      const after = await snapshot(id)
      expect(after).toEqual({
        ...before,
        ...EMPTY,
        updatedAt: expect.any(Date),
        activities: expect.any(Array),
      })
      const noteOf = (activityId: string) =>
        after.activities.find((activity) => activity.id === activityId)?.note
      expect(noteOf(note.id)).toBeNull()
      expect(noteOf(reason.id)).toBe("สมใจโทรมา")
      expect(await snapshot(other.id)).toEqual(otherBefore)
    },
  )

  it("ประวัติบอกว่าใครล้าง โดยไม่มีข้อมูลที่ถูกล้าง", async () => {
    const { id } = await seedOrder()
    await erase(id).expect(204)
    expect(await editedOf(id)).toEqual([
      expect.objectContaining({ note: ERASED_NOTE, createdById: manager.userId }),
    ])
  })

  it("ส่งซ้ำได้ 204 และไม่เพิ่มประวัติ แม้มีเงินค้างขึ้นมาหลังล้าง", async () => {
    const { id } = await seedOrder()
    await erase(id).expect(204)
    await erase(id).expect(204)
    await prisma.order.update({ where: { id }, data: { receivedAmount: "0" } })
    await erase(id).expect(204)
    expect(await editedOf(id)).toHaveLength(1)
  })

  it("ส่งพร้อมกันสองครั้ง ล้างครั้งเดียว", async () => {
    const { id } = await seedOrder()
    let sent: Promise<{ status: number }>[] = []
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${id}::uuid FOR UPDATE`
      sent = [Promise.resolve(erase(id)), Promise.resolve(erase(id))]
      await waitUntilBlocked(2)
    })
    expect((await Promise.all(sent)).map(({ status }) => status)).toEqual([204, 204])
    expect(await editedOf(id)).toHaveLength(1)
  })

  it.each(["PENDING", "CONFIRMED", "IN_PRODUCTION", "READY"] as const)(
    "ออเดอร์ %s ล้างไม่ได้ แม้ยืนยันเรื่องเงินแล้ว",
    async (status) => {
      const { id } = await seedOrder({ status })
      await seedActivity(id, "NOTE")
      await expectRefused(id, 409, "ล้างไม่ได้ เพราะออเดอร์ยังไม่จบ", { isOpenMoneyShown: true })
    },
  )

  it("ออเดอร์ที่มีลูกค้าในระบบล้างจากที่นี่ไม่ได้", async () => {
    const customer = await prisma.customer.create({ data: { name: "สมใจ", phone: "0812345678" } })
    const { id } = await seedOrder({ customerId: customer.id })
    await expectRefused(id, 409, "ออเดอร์นี้มีลูกค้าในระบบ ให้ลบข้อมูลจากหน้าลูกค้า", {
      isOpenMoneyShown: true,
    })
    expect(await prisma.customer.findUniqueOrThrow({ where: { id: customer.id } })).toEqual(
      customer,
    )
  })

  it.each<[string, OrderData, Partial<Prisma.PaymentUncheckedCreateInput> | null]>([
    ["ค้างชำระ", { receivedAmount: "30.50" }, null],
    ["ต้องคืน", { status: "CANCELLED", receivedAmount: "100", refundedAmount: "40" }, null],
    ["มีสลิปรอตรวจ", { status: "CANCELLED" }, { status: "PENDING", amount: "50.00" }],
  ])("%s: ล้างได้เมื่อเห็นยอดแล้วเท่านั้น", async (_label, order, payment) => {
    const { id } = await seedOrder(order)
    if (payment) await seedPayment(id, payment)
    for (const body of [undefined, {}, { isOpenMoneyShown: false }]) {
      await expectRefused(
        id,
        409,
        "ยังไม่ได้ล้าง เพราะออเดอร์นี้ยังมีเงินค้าง กรุณาตรวจยอดล่าสุดแล้วยืนยันอีกครั้ง",
        body,
      )
    }
    await erase(id, { isOpenMoneyShown: true }).expect(204)
    expect(await snapshot(id)).toMatchObject(EMPTY)
  })

  it("ยอดกลับมาค้างระหว่างรอล็อก ตัดสินจากยอดหลังได้ล็อก", async () => {
    const { id } = await seedOrder()
    let sent: Promise<{ status: number }> | undefined
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${id}::uuid FOR UPDATE`
      sent = Promise.resolve(erase(id))
      await waitUntilBlocked()
      await tx.order.update({ where: { id }, data: { receivedAmount: "0" } })
    })
    expect((await sent)?.status).toBe(409)
    expect(await snapshot(id)).toMatchObject(PERSONAL)
  })

  it("พนักงานและครัวล้างไม่ได้", async () => {
    const { id } = await seedOrder()
    for (const session of [staff, kitchen]) {
      await expectRefused(id, 403, "คุณไม่มีสิทธิ์ทำรายการนี้", undefined, session)
    }
  })

  it("ไม่พบออเดอร์ตอบ 404 และ body ผิดรูปแบบตอบ 400 โดยไม่ล้าง", async () => {
    await erase(randomUUID()).expect(404)
    const { id } = await seedOrder()
    await erase(id, { isOpenMoneyShown: "true" }).expect(400)
    await erase(id, { force: true }).expect(400)
    expect(await snapshot(id)).toMatchObject(PERSONAL)
  })

  it("เพิ่มบันทึกหลังล้าง ล้างอีกครั้งได้", async () => {
    const { id } = await seedOrder()
    await erase(id).expect(204)
    expect(await personalDataOf(id)).toBeNull()

    await addNote(id).expect(201)
    expect(await personalDataOf(id)).toEqual({ canErase: true })

    await erase(id).expect(204)
    expect(await personalDataOf(id)).toBeNull()
    expect(await editedOf(id)).toHaveLength(2)
  })

  it.each(["ล้างก่อน", "เพิ่มบันทึกก่อน"])("ล้างพร้อมกับเพิ่มบันทึก (%s) ข้อความที่เหลือยังล้างได้", async (first) => {
    const { id } = await seedOrder()
    const requests = [() => erase(id), () => addNote(id)]
    if (first !== "ล้างก่อน") requests.reverse()
    const sent: Promise<{ status: number }>[] = []
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${id}::uuid FOR UPDATE`
      for (const send of requests) {
        sent.push(Promise.resolve(send()))
        await waitUntilBlocked(sent.length)
      }
    })
    expect((await Promise.all(sent)).map(({ status }) => status).sort()).toEqual([201, 204])

    const left = await prisma.orderActivity.count({
      where: { orderId: id, type: "NOTE", note: { not: null } },
    })
    expect(left).toBe(first === "ล้างก่อน" ? 1 : 0)
    expect(await personalDataOf(id)).toEqual(left ? { canErase: true } : null)
  })
})

describe("personalData ใน GET /orders/:id", () => {
  it("ผู้จัดการล้างได้ พนักงานเห็นว่ามีข้อมูลแต่ล้างไม่ได้", async () => {
    const { id } = await seedOrder()
    expect(await personalDataOf(id)).toEqual({ canErase: true })
    expect(await personalDataOf(id, staff)).toEqual({ canErase: false })
  })

  it.each(Object.entries(PERSONAL))("เหลือแค่ %s ก็ยังล้างได้", async (field, value) => {
    const { id } = await seedOrder({ ...EMPTY, [field]: value })
    expect(await personalDataOf(id)).toEqual({ canErase: true })
  })

  it("ยังไม่จบ มีลูกค้าในระบบ หรือไม่มีข้อมูล ได้ null", async () => {
    const customer = await prisma.customer.create({ data: { name: "สมใจ", phone: "0812345678" } })
    const empty = await seedOrder(EMPTY)
    await seedActivity(empty.id, "STATUS_CHANGED")
    const orders = [
      await seedOrder({ status: "READY" }),
      await seedOrder({ customerId: customer.id }),
      empty,
    ]
    for (const { id } of orders) expect(await personalDataOf(id)).toBeNull()
  })

  it("ออเดอร์จัดส่งที่ล้างแล้วเหลือคำว่า ลบแล้ว ซึ่งไม่นับเป็นข้อมูล", async () => {
    const { id } = await seedOrder({ fulfillment: "DELIVERY" })
    await erase(id).expect(204)
    expect(await snapshot(id)).toMatchObject({
      ...EMPTY,
      recipientName: "ลบแล้ว",
      recipientPhone: "ลบแล้ว",
      address: "ลบแล้ว",
    })
    expect(await personalDataOf(id)).toBeNull()
  })
})
