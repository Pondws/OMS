import { randomUUID } from "node:crypto"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { OrderStatus, UserRole, type Prisma } from "../generated/prisma/client"
import { storageBucket } from "../src/lib/image-storage"
import { rescheduleAccess } from "../src/modules/order/order.edit"
import { createSku, login, prisma, resetShop, waitUntilBlocked } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Body = Record<string, unknown>
type Answer = {
  status: number
  body: { data: Body; message: string; errors?: { field: string }[] }
}

const PATH = "/api/v1/orders"
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const DUE = "2099-01-15T09:00:00.000Z"
const NEW_DUE = "2099-02-01T03:30:00.000Z"
const REASON = "สมใจติดธุระ"
const MOVED = "เลื่อนนัด: 15/01/2099 16:00 เป็น 01/02/2099 10:30"
const NOTE = `${MOVED}\nเหตุผล: ${REASON}`

const sessions = {} as Record<UserRole, Session>
let staff: Session
let manager: Session
let otherStaff: Session

beforeAll(async () => {
  for (const role of Object.values(UserRole)) sessions[role] = await login(role)
  staff = sessions.STAFF
  manager = sessions.MANAGER
  otherStaff = await login("STAFF")
})
beforeEach(async () => {
  await resetShop()
  const storage = Object.getPrototypeOf(storageBucket("order-files")) as ReturnType<
    typeof storageBucket
  >
  vi.spyOn(storage, "createSignedUrls").mockResolvedValue({ data: [], error: null })
})
afterEach(() => vi.restoreAllMocks())

const DELIVERY = {
  fulfillment: "DELIVERY",
  recipientName: "มานี",
  recipientPhone: "0898765432",
  address: "1 ถนนสุขุมวิท",
  postalCode: "10110",
} as const
const createCustomer = (name = "สมใจ", phone = "0812345678") =>
  prisma.customer.create({ data: { name, phone } })
const seed = (data: Partial<Prisma.OrderUncheckedCreateInput> = {}) =>
  prisma.order.create({
    data: {
      requestId: randomUUID(),
      status: "READY",
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: new Date(DUE),
      itemsTotal: "1000",
      total: "1000",
      createdById: staff.userId,
      items: { create: { type: "CUSTOM", name: "เค้ก", unitPrice: "1000", quantity: 1 } },
      ...data,
    },
  })
const snapshot = (id: string) =>
  prisma.order.findUniqueOrThrow({
    where: { id },
    include: { items: true, payments: true, activities: { orderBy: { createdAt: "asc" } } },
  })
const notesOf = async (id: string) => (await snapshot(id)).activities.map(({ note }) => note)
const detail = async (id: string, session = staff) =>
  (await session.agent.get(`${PATH}/${id}`).expect(200)).body.data
const bodyOf = async (id: string, change: Body = {}): Promise<Body> => ({
  updatedAt: (await snapshot(id)).updatedAt.toISOString(),
  dueAt: NEW_DUE,
  reason: REASON,
  ...change,
})
const post = async (id: string, body: Body, session = staff) =>
  (await session.agent.post(`${PATH}/${id}/reschedule`).send(body)) as Answer
const ok = async (id: string, change?: Body, session = staff) => {
  const res = await post(id, await bodyOf(id, change), session)
  expect(res.status, JSON.stringify(res.body)).toBe(200)
  return res.body.data
}
/** ถูกปฏิเสธแล้วต้องไม่มีอะไรเปลี่ยน */
const refused = async (id: string, body: Body, status: number, session = staff) => {
  const before = await snapshot(id)
  const res = await post(id, body, session)
  expect(res.status, JSON.stringify(res.body)).toBe(status)
  expect(await snapshot(id)).toEqual(before)
  return res.body
}

it.each([
  ["รับที่ร้าน", {}],
  ["จัดส่ง", DELIVERY],
])("%s: เปลี่ยนเฉพาะวันรับ และบันทึกเป็นการแก้ไขพร้อมเหตุผล", async (_label, data) => {
  const { id } = await seed(data)
  const before = await snapshot(id)

  const saved = await ok(id)

  const after = await snapshot(id)
  expect(saved).toEqual({
    id,
    status: "READY",
    dueAt: NEW_DUE,
    updatedAt: after.updatedAt.toISOString(),
  })
  expect(after.updatedAt.getTime()).toBeGreaterThan(before.updatedAt.getTime())
  expect(after).toEqual({
    ...before,
    dueAt: new Date(NEW_DUE),
    updatedAt: after.updatedAt,
    activities: [
      expect.objectContaining({
        type: "EDITED",
        fromStatus: null,
        toStatus: null,
        note: NOTE,
        createdById: staff.userId,
        createdAt: after.updatedAt,
      }),
    ],
  })
})

it("พร้อมรับแล้ว เลื่อนได้โดยสต็อกและเงินไม่เปลี่ยน", async () => {
  const sku = await createSku(10)
  const created = await staff.agent
    .post(PATH)
    .send({
      requestId: randomUUID(),
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: DUE,
      items: [{ type: "SKU", skuId: sku.id, unitPrice: "350", quantity: 2 }],
      payment: { method: "CASH", amount: "700" },
    })
    .expect(201)
  const { id } = created.body.data
  for (const [from, to] of [
    ["PENDING", "CONFIRMED"],
    ["CONFIRMED", "READY"],
  ]) {
    const { updatedAt } = await snapshot(id)
    await staff.agent.post(`${PATH}/${id}/status`).send({ from, to, updatedAt }).expect(200)
  }
  const read = async () => ({
    skus: await prisma.productSku.findMany(),
    movements: await prisma.stockMovement.findMany({ orderBy: { id: "asc" } }),
    payments: await prisma.payment.findMany(),
    money: (await detail(id)).money,
  })
  const before = await read()
  expect(before.skus[0].stock).toBe(8)

  await ok(id)

  expect(await read()).toEqual(before)
  expect(await snapshot(id)).toMatchObject({ status: "READY", dueAt: new Date(NEW_DUE) })
})

describe("ใครเลื่อนได้ในสถานะไหน", () => {
  const allowed: Record<OrderStatus, UserRole[]> = {
    PENDING: ["ADMIN", "MANAGER", "STAFF"],
    CONFIRMED: ["ADMIN", "MANAGER", "STAFF"],
    IN_PRODUCTION: ["ADMIN", "MANAGER"],
    READY: ["ADMIN", "MANAGER", "STAFF"],
    COMPLETED: [],
    CANCELLED: [],
  }

  it.each(Object.values(OrderStatus))("%s", async (status) => {
    const isFinal = status === "COMPLETED" || status === "CANCELLED"
    for (const role of ["ADMIN", "MANAGER", "STAFF"] as const) {
      const { id } = await seed({ status })
      const isAllowed = allowed[status].includes(role)
      const { rescheduling } = await detail(id, sessions[role])
      expect(rescheduling).toEqual(
        isFinal
          ? null
          : { isAllowed, blocker: isAllowed ? null : expect.stringMatching(/ผู้จัดการ.*เลื่อนนัด/) },
      )

      if (isAllowed) {
        await ok(id, {}, sessions[role])
        expect((await snapshot(id)).status).toBe(status)
      } else await refused(id, await bodyOf(id), isFinal ? 409 : 403, sessions[role])
    }
    const { id } = await seed({ status })
    await refused(id, await bodyOf(id), 403, sessions.KITCHEN)
  })

  it.each(Object.values(OrderStatus))("ข้อมูลลูกค้าถูกลบแล้ว %s เลื่อนไม่ได้", (status) => {
    const access = rescheduleAccess({ status, role: "ADMIN", isCustomerErased: true })
    expect(access).toMatchObject({ isAllowed: false, isFinal: true })
  })
})

describe("วันใหม่", () => {
  const startOfToday = () => Math.floor((Date.now() + 7 * HOUR) / DAY) * DAY - 7 * HOUR

  it("ต้องไม่ก่อนวันนี้ตามเวลาไทย แม้นัดเดิมผ่านไปแล้ว", async () => {
    const { id } = await seed({ dueAt: new Date(Date.now() - 3 * DAY) })
    const yesterday = new Date(startOfToday() - 1).toISOString()
    const { errors, message } = await refused(id, await bodyOf(id, { dueAt: yesterday }), 400)
    expect(errors?.[0].field).toBe("dueAt")
    expect(message).toBe("วันรับต้องไม่ก่อนวันนี้")

    const today = new Date(startOfToday()).toISOString()
    expect(await ok(id, { dueAt: today })).toMatchObject({ dueAt: today })
  })

  it("ตรงกับนัดเดิมไม่นับเป็นการเลื่อน", async () => {
    const { id } = await seed()
    const { errors } = await refused(id, await bodyOf(id, { dueAt: DUE }), 400)
    expect(errors?.[0].field).toBe("dueAt")
  })
})

it.each<[string, Body]>([
  ["ไม่มีเหตุผล", { reason: undefined }],
  ["เหตุผลว่าง", { reason: " \u200b " }],
  ["เหตุผลหลายบรรทัด", { reason: "ก\nข" }],
  ["เหตุผลยาวเกิน", { reason: "ก".repeat(201) }],
  ["ไม่มีวันใหม่", { dueAt: undefined }],
  ["ไม่บอกเขตเวลา", { dueAt: "2099-02-01T10:30:00" }],
  ["ไกลเกินไป", { dueAt: "2101-01-01T00:00:00Z" }],
  ["ไม่บอกเวอร์ชัน", { updatedAt: undefined }],
  ["ช่องเกิน", { status: "PENDING" }],
])("%s ตอบ 400", async (_label, change) => {
  const { id } = await seed()
  await refused(id, await bodyOf(id, change), 400)
})

it("ไม่พบออเดอร์ตอบ 404", async () => {
  const { id } = await seed()
  expect((await post(randomUUID(), await bodyOf(id))).status).toBe(404)
})

describe("เวอร์ชันและการส่งซ้ำ", () => {
  it("ส่งซ้ำได้ผลครั้งเดียว แม้มีคนเลื่อนหรือเปลี่ยนสถานะต่อแล้ว", async () => {
    const { id } = await seed()
    const body = await bodyOf(id)
    const first = await post(id, body)
    expect(first.status).toBe(200)
    const before = await snapshot(id)
    expect((await post(id, body)).body).toEqual(first.body)
    expect(await snapshot(id)).toEqual(before)

    await ok(id, { dueAt: "2099-03-01T03:30:00.000Z" }, otherStaff)
    await prisma.order.update({ where: { id }, data: { status: "COMPLETED" } })
    const later = await snapshot(id)
    const again = await post(id, body)
    expect(again.status).toBe(200)
    expect(again.body.data).toMatchObject({
      status: "COMPLETED",
      dueAt: "2099-03-01T03:30:00.000Z",
    })
    expect(await snapshot(id)).toEqual(later)
  })

  it("คนอื่นส่งเหมือนกัน คนเดิมส่งวันหรือเหตุผลอื่น หรือสถานะเปลี่ยนไปแล้ว ตอบ 409", async () => {
    const { id } = await seed()
    const body = await bodyOf(id)
    expect((await post(id, body)).status).toBe(200)
    const { errors } = await refused(id, body, 409, otherStaff)
    expect(errors?.[0].field).toBe("updatedAt")
    await refused(id, { ...body, dueAt: "2099-03-01T03:30:00.000Z" }, 409)
    await refused(id, { ...body, reason: "อื่น" }, 409)

    const old = await bodyOf(id, { reason: "ใหม่" })
    await manager.agent
      .post(`${PATH}/${id}/status`)
      .send({ from: "READY", to: "IN_PRODUCTION", updatedAt: old.updatedAt, reason: "ก" })
      .expect(200)
    await refused(id, old, 409, manager)
  })

  it("คำขอเปลี่ยนสถานะจากหน้าที่ยังเห็นนัดเดิม ตอบ 409", async () => {
    const { id } = await seed({ receivedAmount: "1000" })
    const { updatedAt } = await snapshot(id)
    await ok(id)
    await staff.agent
      .post(`${PATH}/${id}/status`)
      .send({ from: "READY", to: "COMPLETED", updatedAt })
      .expect(409)
  })

  it.each([
    ["คนเดียวกันกดซ้ำ สำเร็จทั้งคู่แต่เลื่อนครั้งเดียว", () => staff, [200, 200]],
    ["สองคน สำเร็จคนเดียว", () => otherStaff, [200, 409]],
  ])("ส่งพร้อมกัน: %s", async (_label, getSecond, statuses) => {
    const { id } = await seed()
    const body = await bodyOf(id)
    let sent: Promise<Answer>[] = []
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${id}::uuid FOR UPDATE`
      sent = [post(id, body), post(id, body, getSecond())]
      await waitUntilBlocked(2)
    })
    const answers = await Promise.all(sent)
    expect(answers.map(({ status }) => status).sort()).toEqual(statuses)
    expect(await notesOf(id)).toEqual([NOTE])
  })
})

it("ใบงานครัวขึ้นว่าถูกแก้และเห็นวันใหม่ แต่ไม่ได้รับเหตุผล", async () => {
  const { id } = await seed({ status: "IN_PRODUCTION" })
  const ticket = async () =>
    (await sessions.KITCHEN.agent.get(`/api/v1/production/orders/${id}`).expect(200)).body.data
  expect((await ticket()).editedAt).toBeNull()

  const { updatedAt } = await ok(id, {}, manager)

  const seen = await ticket()
  expect(seen).toMatchObject({ editedAt: updatedAt, dueAt: NEW_DUE })
  expect(JSON.stringify(seen)).not.toContain(REASON)
})

describe("ล้างข้อมูลลูกค้า", () => {
  const finish = (id: string) =>
    prisma.order.update({
      where: { id },
      data: { status: "COMPLETED", receivedAmount: "1000" },
    })

  it("ลบลูกค้าแล้วเหตุผลหายไปทุกครั้งที่เลื่อน แต่วันที่ยังอยู่ และไม่แตะออเดอร์ของคนอื่น", async () => {
    const customer = await createCustomer()
    const { id } = await seed({ customerId: customer.id })
    const other = await seed({ customerId: (await createCustomer("ปิติ", "0800000000")).id })
    await ok(id)
    await ok(id, { dueAt: DUE })
    await ok(other.id)
    await finish(id)

    await manager.agent
      .delete(`/api/v1/customers/${customer.id}`)
      .send({ shownOrderIds: [] })
      .expect(204)

    expect(await notesOf(id)).toEqual([MOVED, "เลื่อนนัด: 01/02/2099 10:30 เป็น 15/01/2099 16:00"])
    expect(await notesOf(other.id)).toEqual([NOTE])
  })

  it("ลูกค้าหน้าร้านที่เหลือแค่เหตุผล ยังล้างได้ แล้วไม่เหลืออะไรให้ล้างอีก", async () => {
    const { id } = await seed()
    await ok(id)
    await finish(id)
    expect((await detail(id, manager)).personalData).toEqual({ canErase: true })

    await manager.agent.delete(`${PATH}/${id}/personal-data`).expect(204)

    expect(await notesOf(id)).toEqual([MOVED, "ล้างข้อมูลส่วนตัวของลูกค้าหน้าร้าน"])
    expect((await detail(id, manager)).personalData).toBeNull()
  })

  it("เปลี่ยนลูกค้าของออเดอร์ เหตุผลของคนเดิมถูกล้าง เพราะลบคนเดิมแล้วหาไม่เจอ", async () => {
    const [from, to] = [await createCustomer(), await createCustomer("ปิติ", "0800000000")]
    const { id } = await seed({ status: "CONFIRMED", customerId: from.id })
    await ok(id)
    const { updatedAt, items } = await snapshot(id)
    await staff.agent
      .put(`${PATH}/${id}`)
      .send({
        updatedAt,
        channel: "STORE",
        fulfillment: "PICKUP",
        customerId: to.id,
        dueAt: NEW_DUE,
        items: [{ type: "CUSTOM", id: items[0].id, name: "เค้ก", unitPrice: "1000", quantity: 1 }],
      })
      .expect(200)

    const [moved, edited] = await notesOf(id)
    expect(moved).toBe(MOVED)
    expect(edited).toMatch(/\nล้างเหตุผลที่เลื่อนนัดของลูกค้าเดิม\nยอดรวม/)
  })
})
