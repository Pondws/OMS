import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import type { Prisma } from "../generated/prisma/client"
import { login, prisma, resetShop, waitUntilBlocked } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
let staff: Session
let manager: Session

beforeAll(async () => {
  staff = await login("STAFF")
  manager = await login("MANAGER")
})
beforeEach(resetShop)

const PATH = "/api/v1/customers"
const PHONE = "0812345678"

const create = async (body: Record<string, unknown> = {}) =>
  (
    await staff.agent
      .post(PATH)
      .send({ name: "สมใจ", phone: PHONE, ...body })
      .expect(201)
  ).body.data
const list = async (query: Record<string, unknown> = {}) =>
  (await staff.agent.get(PATH).query(query).expect(200)).body
const detail = async (id: string) => (await staff.agent.get(`${PATH}/${id}`).expect(200)).body.data

const createOrder = (data: Partial<Prisma.OrderUncheckedCreateInput> = {}) =>
  prisma.order.create({
    data: {
      requestId: randomUUID(),
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: new Date("2027-01-15T09:00:00Z"),
      itemsTotal: "100.00",
      total: "100.00",
      createdById: staff.userId,
      ...data,
    },
  })

const addressBody = (overrides: Record<string, unknown> = {}) => ({
  label: "บ้าน",
  recipientName: "สมใจ",
  recipientPhone: "081-234-5678",
  address: "1 ถนนสุขุมวิท",
  postalCode: "10110",
  ...overrides,
})
const addAddress = async (customerId: string, overrides: Record<string, unknown> = {}) =>
  (
    await staff.agent
      .post(`${PATH}/${customerId}/addresses`)
      .send(addressBody(overrides))
      .expect(201)
  ).body.data
const defaultsOf = async (customerId: string) =>
  (await detail(customerId)).addresses
    .filter((address: { isDefault: boolean }) => address.isDefault)
    .map(({ id }: { id: string }) => id)

/** ให้คำขอไปรอล็อกของลูกค้าคนนี้ก่อน แล้วค่อยปล่อยพร้อมกัน */
const raceOnCustomer = async <T>(id: string, requests: (() => PromiseLike<T>)[]) => {
  let sent: Promise<T>[] = []
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM customer WHERE id = ${id}::uuid FOR UPDATE`
    sent = requests.map((send) => Promise.resolve(send()))
    await waitUntilBlocked(requests.length)
  })
  return Promise.all(sent)
}

describe("POST /customers", () => {
  it("ตัดขีดและช่องว่างในเบอร์ และเก็บช่องที่ไม่กรอกเป็น null", async () => {
    const data = await create({ phone: " 081-234 5678 ", email: "", note: " " })

    expect(data).toEqual({
      id: expect.any(String),
      name: "สมใจ",
      phone: PHONE,
      email: null,
      allergies: null,
      note: null,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
      addresses: [],
    })
    expect(await detail(data.id)).toEqual(data)
  })

  it.each([
    ["ไม่มีเบอร์", { phone: undefined }, "phone"],
    ["เบอร์สั้นไป", { phone: "081-234" }, "phone"],
    ["เบอร์เป็นตัวอักษร", { phone: "ลบแล้ว" }, "phone"],
    ["ชื่อว่าง", { name: " " }, "name"],
    ["อีเมลผิด", { email: "somjai" }, "email"],
  ])("%s ตอบ 400", async (_label, overrides, field) => {
    const res = await staff.agent.post(PATH).send({ name: "สมใจ", phone: PHONE, ...overrides })
    expect(res.status).toBe(400)
    expect(res.body.errors).toEqual([expect.objectContaining({ field })])
  })

  it("เบอร์ซ้ำตอบ 409 พร้อม id และชื่อของลูกค้าเดิม แม้พิมพ์มีขีด", async () => {
    const { id } = await create()

    const res = await staff.agent.post(PATH).send({ name: "คนอื่น", phone: "081-234-5678" })

    expect(res.status).toBe(409)
    expect(res.body).toEqual({
      message: "เบอร์โทรนี้ถูกใช้แล้ว",
      errors: [{ field: "phone", message: "เบอร์โทรนี้ถูกใช้แล้ว" }],
      data: { id, name: "สมใจ" },
    })
    expect(await prisma.customer.count()).toBe(1)
  })

  it("เบอร์เดียวกันพร้อมกัน สำเร็จคนเดียว อีกคนได้ลูกค้าที่เพิ่งสร้าง", async () => {
    const send = () => staff.agent.post(PATH).send({ name: "สมใจ", phone: PHONE })
    const results = await Promise.all([send(), send()])

    const created = results.find(({ status }) => status === 201)
    const refused = results.find(({ status }) => status === 409)
    expect(refused?.body.data).toEqual({ id: created?.body.data.id, name: "สมใจ" })
  })
})

describe("GET /customers", () => {
  it("รวมจำนวนออเดอร์ ยอดซื้อ และวันที่สั่งล่าสุด โดยไม่นับที่ยกเลิก", async () => {
    const buyer = await create()
    await create({ name: "ใหม่", phone: "0898765432" })
    const order = { customerId: buyer.id }
    await createOrder({ ...order, status: "COMPLETED", createdAt: new Date("2026-01-01") })
    await createOrder({
      ...order,
      itemsTotal: "0.10",
      total: "0.10",
      createdAt: new Date("2026-02-01"),
    })
    await createOrder({ ...order, status: "CANCELLED", createdAt: new Date("2026-03-01") })
    await createOrder()

    const { data, meta } = await list()

    expect(meta).toEqual({ page: 1, limit: 20, total: 2, totalPages: 1 })
    expect(data).toEqual([
      expect.objectContaining({
        name: "ใหม่",
        orderCount: 0,
        totalSpent: "0.00",
        lastOrderedAt: null,
      }),
      {
        id: buyer.id,
        name: "สมใจ",
        phone: PHONE,
        email: null,
        orderCount: 2,
        totalSpent: "100.10",
        lastOrderedAt: "2026-02-01T00:00:00.000Z",
      },
    ])
  })

  it.each([
    ["ชื่อ", "สมใ"],
    ["เบอร์มีขีด", "081-234"],
    ["เบอร์มีช่องว่าง", "234 5678"],
    ["อีเมลไม่สนตัวพิมพ์", "SOM_JAI@"],
  ])("ค้นด้วย%s", async (_label, search) => {
    const { id } = await create({ email: "som_jai@example.com" })
    await create({ name: "มานี", phone: "0899999999", email: "somXjai@example.com" })

    const { data, meta } = await list({ search })

    expect(data.map((row: { id: string }) => row.id)).toEqual([id])
    expect(meta.total).toBe(1)
  })

  it("คำค้นที่เป็นแค่ขีดไม่ตรงกับทุกเบอร์", async () => {
    await create()
    expect((await list({ search: "-" })).data).toEqual([])
  })

  it("แบ่งหน้า", async () => {
    await create()
    await create({ name: "ใหม่", phone: "0898765432" })
    const { data, meta } = await list({ page: 2, limit: 1 })
    expect(data).toEqual([expect.objectContaining({ name: "สมใจ" })])
    expect(meta).toEqual({ page: 2, limit: 1, total: 2, totalPages: 2 })
  })
})

describe("PUT /customers/:id", () => {
  const update = (id: string, body: Record<string, unknown>) =>
    staff.agent.put(`${PATH}/${id}`).send({ name: "สมใจ", phone: PHONE, ...body })

  it("แก้ข้อมูลและล้างช่องที่ส่งค่าว่าง", async () => {
    const { id, updatedAt } = await create({ allergies: "ถั่ว", note: "ชอบหวานน้อย" })

    const res = await update(id, { name: "สมใจ ใจดี", allergies: "", updatedAt }).expect(200)

    expect(res.body.data).toMatchObject({
      name: "สมใจ ใจดี",
      allergies: null,
      note: "ชอบหวานน้อย",
    })
    expect(res.body.data.updatedAt > updatedAt).toBe(true)
  })

  it("แก้จากข้อมูลเก่าตอบ 409 และไม่บันทึก", async () => {
    const { id, updatedAt } = await create()
    await update(id, { name: "คนแรก", updatedAt }).expect(200)

    const res = await update(id, { name: "คนหลัง", updatedAt }).expect(409)

    expect(res.body).toEqual({ message: "มีคนแก้ไขรายการนี้ไปแล้ว กรุณาโหลดใหม่" })
    expect((await detail(id)).name).toBe("คนแรก")
  })

  it("แก้พร้อมกันสองคน สำเร็จคนเดียว", async () => {
    const { id, updatedAt } = await create()
    const results = await raceOnCustomer(id, [
      () => update(id, { name: "ก", updatedAt }),
      () => update(id, { name: "ข", updatedAt }),
    ])
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409])
  })

  it("เปลี่ยนเป็นเบอร์ของคนอื่นตอบ 409 พร้อมคนนั้น ส่วนเบอร์เดิมของตัวเองบันทึกได้", async () => {
    const other = await create({ name: "มานี", phone: "0898765432" })
    const { id, updatedAt } = await create()

    const res = await update(id, { phone: "089-876-5432", updatedAt }).expect(409)
    expect(res.body.data).toEqual({ id: other.id, name: "มานี" })

    await update(id, { updatedAt }).expect(200)
  })

  it("ไม่ส่ง updatedAt ตอบ 400 และไม่พบลูกค้าตอบ 404", async () => {
    const { id, updatedAt } = await create()
    await update(id, {}).expect(400)
    await update(randomUUID(), { updatedAt }).expect(404)
  })
})

describe("ที่อยู่", () => {
  it("ที่อยู่แรกเป็นที่อยู่หลัก ที่อยู่ถัดไปไม่ใช่", async () => {
    const { id } = await create()
    const first = await addAddress(id)
    const second = await addAddress(id, { label: "", postalCode: "" })

    expect(first).toEqual({
      ...addressBody({ recipientPhone: PHONE }),
      id: expect.any(String),
      isDefault: true,
    })
    expect(second).toMatchObject({ label: null, postalCode: null, isDefault: false })
    expect((await detail(id)).addresses.map((a: { id: string }) => a.id)).toEqual([
      first.id,
      second.id,
    ])
  })

  it("เพิ่มที่อยู่แรกพร้อมกัน ได้ที่อยู่หลักที่เดียว", async () => {
    const { id } = await create()
    const add = () => staff.agent.post(`${PATH}/${id}/addresses`).send(addressBody())

    const results = await raceOnCustomer(id, [add, add])

    expect(results.map(({ status }) => status)).toEqual([201, 201])
    expect(await defaultsOf(id)).toHaveLength(1)
  })

  it("แก้ที่อยู่โดยไม่เปลี่ยนที่อยู่หลัก", async () => {
    const { id } = await create()
    const { id: addressId } = await addAddress(id)

    const res = await staff.agent
      .put(`${PATH}/${id}/addresses/${addressId}`)
      .send(addressBody({ address: "2 ถนนสีลม" }))
      .expect(200)

    expect(res.body.data).toMatchObject({ id: addressId, address: "2 ถนนสีลม", isDefault: true })
  })

  it("ตั้งที่อยู่หลักใหม่ และตั้งสองที่พร้อมกันไม่ชนกัน", async () => {
    const { id } = await create()
    await addAddress(id)
    const [b, c] = [await addAddress(id), await addAddress(id)]
    const setDefault = (addressId: string) =>
      staff.agent.patch(`${PATH}/${id}/addresses/${addressId}/default`)

    const res = await setDefault(b.id).expect(200)
    expect(res.body.data).toMatchObject({ id: b.id, isDefault: true })
    expect(await defaultsOf(id)).toEqual([b.id])

    const results = await raceOnCustomer(id, [() => setDefault(b.id), () => setDefault(c.id)])
    expect(results.map(({ status }) => status)).toEqual([200, 200])
    expect(await defaultsOf(id)).toHaveLength(1)
  })

  it("ตั้งที่อยู่หลักใหม่แล้วลำดับไม่ขยับ", async () => {
    const { id } = await create()
    const [a, b, c] = [await addAddress(id), await addAddress(id), await addAddress(id)]

    await staff.agent.patch(`${PATH}/${id}/addresses/${c.id}/default`).expect(200)

    const { addresses } = await detail(id)
    expect(addresses.map((address: { id: string }) => address.id)).toEqual([a.id, b.id, c.id])
    expect(await defaultsOf(id)).toEqual([c.id])
  })

  it("พนักงานลบได้ ลบที่อยู่หลักแล้วที่เก่าสุดที่เหลือเป็นหลักแทน", async () => {
    const { id } = await create()
    const [a, b, c] = [await addAddress(id), await addAddress(id), await addAddress(id)]
    const remove = (addressId: string) =>
      staff.agent.delete(`${PATH}/${id}/addresses/${addressId}`).expect(204)

    await remove(a.id)
    expect(await defaultsOf(id)).toEqual([b.id])
    await remove(c.id)
    expect(await defaultsOf(id)).toEqual([b.id])
    await remove(b.id)
    expect((await detail(id)).addresses).toEqual([])
  })

  it("ที่อยู่ของลูกค้าคนอื่นตอบ 404 ทุกคำสั่ง", async () => {
    const owner = await create()
    const other = await create({ phone: "0898765432" })
    const address = await addAddress(owner.id)
    const url = `${PATH}/${other.id}/addresses/${address.id}`

    await staff.agent.put(url).send(addressBody()).expect(404)
    await staff.agent.patch(`${url}/default`).expect(404)
    await staff.agent.delete(url).expect(404)
    expect((await detail(owner.id)).addresses).toEqual([address])
  })

  it.each([
    ["recipientName", ""],
    ["recipientPhone", "123"],
    ["address", " "],
    ["postalCode", "1011"],
  ])("%s เป็น %j ตอบ 400", async (field, value) => {
    const { id } = await create()
    const res = await staff.agent
      .post(`${PATH}/${id}/addresses`)
      .send(addressBody({ [field]: value }))
    expect(res.status).toBe(400)
    expect(res.body.errors).toEqual([expect.objectContaining({ field })])
  })
})

describe("DELETE /customers/:id", () => {
  const erase = (id: string, shownOrderIds: string[] = []) =>
    manager.agent.delete(`${PATH}/${id}`).send({ shownOrderIds })

  it("พนักงานลบไม่ได้", async () => {
    const { id } = await create()
    await staff.agent.delete(`${PATH}/${id}`).expect(403)
    await detail(id)
  })

  it.each(["PENDING", "CONFIRMED", "IN_PRODUCTION", "READY"] as const)(
    "มีออเดอร์ %s ลบไม่ได้ และข้อมูลยังอยู่ครบ",
    async (status) => {
      const { id } = await create()
      await createOrder({ customerId: id, status, customerName: "สมใจ" })

      const res = await erase(id).expect(409)

      expect(res.body.message).toContain("1")
      expect(await detail(id)).toMatchObject({ name: "สมใจ", phone: PHONE })
      expect((await prisma.order.findFirstOrThrow()).customerName).toBe("สมใจ")
    },
  )

  it("ล้างข้อมูลส่วนตัวทั้งในลูกค้าและออเดอร์เก่า แต่เก็บยอด สลิป และเหตุผล", async () => {
    const { id } = await create({ email: "a@example.com", allergies: "ถั่ว", note: "โน้ต" })
    await addAddress(id)
    const personal = {
      customerId: id,
      customerName: "สมใจ",
      customerPhone: PHONE,
      recipientName: "สมใจ",
      recipientPhone: PHONE,
      address: "1 ถนนสุขุมวิท",
      postalCode: "10110",
      allergyNote: "ถั่ว",
      instructions: "โทรหาสมใจ",
    }
    const delivery = await createOrder({
      ...personal,
      fulfillment: "DELIVERY",
      status: "COMPLETED",
    })
    const pickup = await createOrder({ ...personal, status: "CANCELLED" })
    const note = (type: "NOTE" | "STATUS_CHANGED", orderId = delivery.id) =>
      prisma.orderActivity.create({
        data: { orderId, type, note: "สมใจโทรมา", createdById: staff.userId },
      })
    const [internalNote, statusChange] = [await note("NOTE"), await note("STATUS_CHANGED")]
    await prisma.payment.create({
      data: {
        orderId: delivery.id,
        requestId: randomUUID(),
        kind: "RECEIPT",
        method: "TRANSFER",
        status: "CONFIRMED",
        amount: "100.00",
        slipPath: "slips/a.webp",
        createdById: staff.userId,
      },
    })
    const untouched = await createOrder({ customerName: "คนอื่น" })
    const untouchedNote = await note("NOTE", untouched.id)

    await erase(id, [delivery.id]).expect(204)

    expect(await prisma.customer.findUniqueOrThrow({ where: { id } })).toMatchObject({
      name: "ลบแล้ว",
      phone: null,
      email: null,
      allergies: null,
      note: null,
      deletedAt: expect.any(Date),
    })
    expect(await prisma.customerAddress.count()).toBe(0)

    const erased = {
      customerName: null,
      customerPhone: null,
      postalCode: null,
      allergyNote: null,
      instructions: null,
    }
    const orderOf = (orderId: string) =>
      prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: { payments: true } })
    const deliveryAfter = await orderOf(delivery.id)
    expect(deliveryAfter).toMatchObject({
      ...erased,
      customerId: id,
      recipientName: "ลบแล้ว",
      recipientPhone: "ลบแล้ว",
      address: "ลบแล้ว",
      payments: [expect.objectContaining({ slipPath: "slips/a.webp" })],
    })
    expect(deliveryAfter.total.toFixed(2)).toBe("100.00")
    expect(await orderOf(pickup.id)).toMatchObject({
      ...erased,
      recipientName: null,
      recipientPhone: null,
      address: null,
    })
    expect((await orderOf(untouched.id)).customerName).toBe("คนอื่น")

    const noteOf = async (activityId: string) =>
      (await prisma.orderActivity.findUniqueOrThrow({ where: { id: activityId } })).note
    expect(await noteOf(internalNote.id)).toBeNull()
    expect(await noteOf(statusChange.id)).toBe("สมใจโทรมา")
    expect(await noteOf(untouchedNote.id)).toBe("สมใจโทรมา")
  })

  it("ลบแล้วทุกคำสั่งตอบ 404 ไม่อยู่ในรายการ และใช้เบอร์เดิมสร้างใหม่ได้", async () => {
    const { id, updatedAt } = await create()
    await erase(id).expect(204)

    const url = `${PATH}/${id}`
    await staff.agent.get(url).expect(404)
    await staff.agent.put(url).send({ name: "ก", phone: PHONE, updatedAt }).expect(404)
    await staff.agent.post(`${url}/addresses`).send(addressBody()).expect(404)
    await erase(id).expect(404)
    expect((await list()).data).toEqual([])
    await create()
  })

  it("รอออเดอร์ที่กำลังสร้างให้ลูกค้าคนเดียวกัน แล้วไม่ลบ", async () => {
    const { id } = await create()
    let sent: Promise<{ status: number }> | undefined

    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM customer WHERE id = ${id}::uuid FOR UPDATE`
      sent = Promise.resolve(erase(id))
      await waitUntilBlocked()
      await tx.order.create({
        data: {
          requestId: randomUUID(),
          customerId: id,
          channel: "STORE",
          fulfillment: "PICKUP",
          dueAt: new Date("2027-01-15T09:00:00Z"),
          itemsTotal: "100.00",
          total: "100.00",
          createdById: staff.userId,
        },
      })
    })

    expect((await sent)?.status).toBe(409)
    await detail(id)
  })
})

describe("ลบลูกค้าที่ยังมีเงินค้าง", () => {
  const openMoneyOf = async (id: string) =>
    (await manager.agent.get(`${PATH}/${id}/open-money`).expect(200)).body.data
  const erase = (id: string, shownOrderIds?: string[]) =>
    manager.agent.delete(`${PATH}/${id}`).send(shownOrderIds && { shownOrderIds })
  const pay = (path: string, body: Record<string, unknown>) =>
    manager.agent
      .post(`/api/v1/payments${path}`)
      .send({ requestId: randomUUID(), method: "CASH", reason: "ทดสอบ", ...body })
  const seedPayment = (orderId: string, data: Partial<Prisma.PaymentUncheckedCreateInput> = {}) =>
    prisma.payment.create({
      data: {
        orderId,
        requestId: randomUUID(),
        kind: "RECEIPT",
        method: "CASH",
        status: "CONFIRMED",
        amount: "100.00",
        createdById: staff.userId,
        ...data,
      },
    })
  const NOTHING = { outstanding: "0.00", amountToReturn: "0.00", pendingAmount: "0.00" }

  const CASES: [
    string,
    Partial<Prisma.OrderUncheckedCreateInput>,
    Partial<Prisma.PaymentUncheckedCreateInput> | null,
    Partial<typeof NOTHING>,
  ][] = [
    [
      "สำเร็จแต่ยังค้างชำระ",
      { status: "COMPLETED", receivedAmount: "30.50" },
      null,
      { outstanding: "69.50" },
    ],
    [
      "ยกเลิกแล้วต้องคืนเงิน",
      { status: "CANCELLED", receivedAmount: "100.00", refundedAmount: "40.00" },
      null,
      { amountToReturn: "60.00" },
    ],
    [
      "ยกเลิกแล้วแต่มีสลิปรอตรวจ",
      { status: "CANCELLED" },
      { method: "TRANSFER", status: "PENDING", amount: "50.00" },
      { pendingAmount: "50.00" },
    ],
  ]

  it.each(CASES)("%s: อยู่ในรายการ และลบได้เมื่อเห็นแล้วเท่านั้น", async (_, order, payment, open) => {
    const { id } = await create()
    const { id: orderId, number } = await createOrder({ customerId: id, ...order })
    if (payment) await seedPayment(orderId, payment)
    const expected = [{ id: orderId, number, ...NOTHING, ...open }]

    expect(await openMoneyOf(id)).toEqual(expected)
    for (const shown of [undefined, [], [randomUUID()]]) {
      const res = await erase(id, shown).expect(409)
      expect(res.body.data).toEqual(expected)
    }
    expect(await detail(id)).toMatchObject({ name: "สมใจ", phone: PHONE })

    await erase(id, [orderId]).expect(204)
  })

  it("ไม่มีเงินค้าง รายการว่างและลบได้ ไม่รวมสลิปที่ไม่ผ่านหรือออเดอร์ของคนอื่น", async () => {
    const { id } = await create()
    const paid = await createOrder({ customerId: id, status: "COMPLETED", receivedAmount: "100" })
    await createOrder({ customerId: id, status: "CANCELLED" })
    await seedPayment(paid.id, { method: "TRANSFER", status: "REJECTED" })
    await createOrder({ status: "COMPLETED" })

    expect(await openMoneyOf(id)).toEqual([])
    await erase(id).expect(204)
  })

  it("เห็นไม่ครบตอบ 409 พร้อมรายการล่าสุดทั้งหมด เรียงตามเลขออเดอร์", async () => {
    const { id } = await create()
    const a = await createOrder({ customerId: id, status: "COMPLETED" })
    const b = await createOrder({ customerId: id, status: "COMPLETED" })

    const res = await erase(id, [b.id]).expect(409)

    expect(res.body.data.map((order: { id: string }) => order.id)).toEqual([a.id, b.id])
    await detail(id)
  })

  it("รับเงินครบหลังเปิดกล่อง ลบได้ ส่วนเงินที่กลับมาค้างหลังเปิดกล่องตอบ 409", async () => {
    const { id } = await create()
    const { id: orderId } = await createOrder({ customerId: id, status: "COMPLETED" })
    const receipt = await pay("", { orderId, amount: "100" }).expect(201)
    expect(await openMoneyOf(id)).toEqual([])

    await manager.agent
      .post(`/api/v1/payments/${receipt.body.data.id}/void`)
      .send({ reason: "บันทึกผิด" })
      .expect(200)
    const res = await erase(id, []).expect(409)
    expect(res.body.data).toMatchObject([{ id: orderId, outstanding: "100.00" }])

    await pay("", { orderId, amount: "100" }).expect(201)
    await erase(id, []).expect(204)
  })

  it("คืนเงินหลังเปิดกล่อง: คืนบางส่วนยังต้องเคยเห็น คืนครบแล้วลบได้", async () => {
    const { id } = await create()
    const { id: orderId } = await createOrder({
      customerId: id,
      status: "CANCELLED",
      receivedAmount: "100.00",
    })

    await pay("/refunds", { orderId, amount: "40" }).expect(201)
    const res = await erase(id, []).expect(409)
    expect(res.body.data).toMatchObject([{ id: orderId, amountToReturn: "60.00" }])
    await pay("/refunds", { orderId, amount: "60" }).expect(201)
    await erase(id, []).expect(204)
  })

  /** ให้คำขอเข้าคิวรอล็อกของออเดอร์ตามลำดับที่ส่ง */
  const queueOnOrder = async (
    orderId: string,
    sends: (() => PromiseLike<{ status: number }>)[],
  ) => {
    const sent: Promise<{ status: number }>[] = []
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${orderId}::uuid FOR UPDATE`
      for (const send of sends) {
        sent.push(Promise.resolve(send()))
        await waitUntilBlocked(sent.length)
      }
    })
    return (await Promise.all(sent)).map(({ status }) => status)
  }

  it("ลบพร้อมกับรับเงิน ตัดสินจากยอดหลังได้ล็อก ไม่ใช่ยอดตอนส่งคำขอ", async () => {
    const { id } = await create()
    const { id: orderId } = await createOrder({ customerId: id, status: "COMPLETED" })
    const receive = () => pay("", { orderId, amount: "100" })

    expect(await queueOnOrder(orderId, [receive, () => erase(id, [])])).toEqual([201, 204])
  })

  it("ลบพร้อมกับยกเลิกรายการรับเงิน ใครได้ล็อกก่อนตัดสินว่าลบได้หรือไม่", async () => {
    const seedPaid = async (phone: string) => {
      const { id } = await create({ phone })
      const order = await createOrder({
        customerId: id,
        status: "COMPLETED",
        receivedAmount: "100.00",
      })
      const receipt = await seedPayment(order.id)
      const undo = () =>
        manager.agent.post(`/api/v1/payments/${receipt.id}/void`).send({ reason: "บันทึกผิด" })
      return { orderId: order.id, undo, erase: () => erase(id, []) }
    }

    const a = await seedPaid("0811111111")
    expect(await queueOnOrder(a.orderId, [a.undo, a.erase])).toEqual([200, 409])
    const b = await seedPaid("0822222222")
    expect(await queueOnOrder(b.orderId, [b.erase, b.undo])).toEqual([204, 200])
  })

  it("พนักงานดูรายการไม่ได้ และลูกค้าที่ถูกลบหรือไม่มีจริงตอบ 404", async () => {
    const { id } = await create()
    await staff.agent.get(`${PATH}/${id}/open-money`).expect(403)
    await erase(id).expect(204)
    await manager.agent.get(`${PATH}/${id}/open-money`).expect(404)
    await manager.agent.get(`${PATH}/${randomUUID()}/open-money`).expect(404)
  })

  it("รายการที่เห็นผิดรูปแบบตอบ 400 และไม่ลบ", async () => {
    const { id } = await create()
    await erase(id, ["x"]).expect(400)
    await detail(id)
  })
})

it("ครัวเรียก API ลูกค้าไม่ได้", async () => {
  const kitchen = await login("KITCHEN")
  const { id } = await create()
  const address = await addAddress(id)
  const url = `${PATH}/${id}`

  await kitchen.agent.get(PATH).expect(403)
  await kitchen.agent.get(url).expect(403)
  await kitchen.agent.post(PATH).send({ name: "ก", phone: "0898765432" }).expect(403)
  await kitchen.agent.delete(`${url}/addresses/${address.id}`).expect(403)
})
