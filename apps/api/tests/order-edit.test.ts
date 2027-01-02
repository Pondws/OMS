import { randomUUID } from "node:crypto"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { OrderStatus, type Prisma, type UserRole } from "../generated/prisma/client"
import { storageBucket } from "../src/lib/image-storage"
import { createSku, login, prisma, resetShop, waitUntilBlocked } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Body = Record<string, unknown>
type Item = Body & { id?: string }
type EditBody = Body & { items: Item[] }
type Answer = {
  status: number
  body: { data: Body; message: string; errors?: { field: string }[] }
}

const PATH = "/api/v1/orders"
const PHONE = "0812345678"
const DAY = 24 * 60 * 60 * 1000
const DUE = "2099-01-15T09:00:00.000Z"

const sessions = {} as Record<UserRole, Session>
let staff: Session
let manager: Session
let otherStaff: Session

beforeAll(async () => {
  for (const role of ["ADMIN", "MANAGER", "STAFF", "KITCHEN"] as const) {
    sessions[role] = await login(role)
  }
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

const createCustomer = (data: Partial<Prisma.CustomerUncheckedCreateInput> = {}) =>
  prisma.customer.create({ data: { name: "สมใจ", phone: PHONE, ...data } })
const createNext = () => createCustomer({ name: "ปิติ", phone: "0800000000" })
const imagePath = () => `references/${randomUUID()}.webp`

const customItem = (overrides: Body = {}) => ({
  type: "CUSTOM",
  name: "เค้กวันเกิด",
  unitPrice: "1000",
  quantity: 1,
  ...overrides,
})
const skuItem = (skuId: string, overrides: Body = {}) => ({
  type: "SKU",
  skuId,
  unitPrice: "350",
  quantity: 2,
  ...overrides,
})
const createBody = (overrides: Body = {}) => ({
  requestId: randomUUID(),
  channel: "LINE",
  fulfillment: "PICKUP",
  dueAt: DUE,
  items: [customItem()],
  ...overrides,
})
const delivery = (customerId: string, overrides: Body = {}) => ({
  customerId,
  fulfillment: "DELIVERY",
  recipientName: "มานี",
  recipientPhone: "0898765432",
  address: "1 ถนนสุขุมวิท",
  postalCode: "10110",
  deliveryFee: "60",
  ...overrides,
})

/** สร้างผ่าน API จริง แล้วตั้งสถานะหรือยอดเงินตรง ๆ */
const create = async (body: Body = {}, data: Prisma.OrderUncheckedUpdateInput = {}) => {
  const res = await staff.agent.post(PATH).send(createBody(body)).expect(201)
  const { id } = res.body.data as { id: string }
  const { updatedAt } = await prisma.order.findUniqueOrThrow({ where: { id } })
  await prisma.order.update({ where: { id }, data: { ...data, updatedAt } })
  return id
}
const detail = async (id: string, session = staff) =>
  (await session.agent.get(`${PATH}/${id}`).expect(200)).body.data

/** เนื้อหาที่ฟอร์มส่งเมื่อเปิดแล้วไม่ได้แก้อะไร */
const formBody = async (id: string): Promise<EditBody & { updatedAt: string }> => {
  const order = await detail(id)
  const recipient =
    order.fulfillment === "DELIVERY"
      ? {
          customerId: order.customer.id,
          recipientName: order.recipientName,
          recipientPhone: order.recipientPhone,
          address: order.address,
          postalCode: order.postalCode,
          deliveryFee: order.money.deliveryFee,
        }
      : order.customer
        ? { customerId: order.customer.id }
        : { customerName: order.customerName, customerPhone: order.customerPhone }
  return {
    updatedAt: order.updatedAt,
    channel: order.channel,
    fulfillment: order.fulfillment,
    dueAt: order.dueAt,
    discount: order.money.discount,
    discountReason: order.money.discountReason,
    allergyNote: order.allergyNote,
    instructions: order.instructions,
    ...recipient,
    items: order.items.map((item: Body & { images: { path: string }[] }) =>
      item.type === "SKU"
        ? { type: "SAVED_SKU", id: item.id, quantity: item.quantity }
        : {
            type: "CUSTOM",
            id: item.id,
            name: item.name,
            details: item.details,
            cakeMessage: item.cakeMessage,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            imagePaths: item.images.map(({ path }) => path),
          },
    ),
  }
}
const put = async (id: string, body: Body, session = staff) =>
  (await session.agent.put(`${PATH}/${id}`).send(body)) as Answer
const edit = async (id: string, change: Body | ((body: EditBody) => Body), session = staff) => {
  const body = await formBody(id)
  return put(id, { ...body, ...(typeof change === "function" ? change(body) : change) }, session)
}
const editOk = async (...args: Parameters<typeof edit>) => {
  const res = await edit(...args)
  expect(res.status, JSON.stringify(res.body)).toBe(200)
  return res.body.data
}
const withQuantity =
  (quantity: number, index = 0) =>
  (body: EditBody) => ({
    items: body.items.map((item, i) => (i === index ? { ...item, quantity } : item)),
  })

const snapshot = (id: string) =>
  prisma.order.findUniqueOrThrow({
    where: { id },
    include: {
      items: { orderBy: { sortOrder: "asc" }, include: { images: true } },
      activities: { orderBy: { createdAt: "asc" } },
      payments: true,
    },
  })
const editsOf = async (orderId: string) =>
  prisma.orderActivity.findMany({
    where: { orderId, type: "EDITED" },
    orderBy: { createdAt: "asc" },
  })
/** ส่งจากหน้าที่เพิ่งโหลด ระบุ `shownCustomerId` เมื่อหน้ายังแสดงลูกค้าเดิม */
const sendNote = async (id: string, shownCustomerId?: string | null) => {
  const order = await prisma.order.findUniqueOrThrow({ where: { id } })
  const customerId = shownCustomerId === undefined ? order.customerId : shownCustomerId
  const body = { requestId: randomUUID(), note: "สมใจแพ้ถั่ว", customerId }
  return (await staff.agent.post(`${PATH}/${id}/notes`).send(body)) as Answer
}
const notesOf = async (orderId: string) => {
  const notes = await prisma.orderActivity.findMany({ where: { orderId, type: "NOTE" } })
  return notes.map(({ note }) => note)
}
/** ถูกปฏิเสธแล้วต้องไม่มีอะไรเปลี่ยน */
const refused = async (id: string, send: () => Promise<Answer>, status: number) => {
  const before = await snapshot(id)
  const res = await send()
  expect(res.status, JSON.stringify(res.body)).toBe(status)
  expect(await snapshot(id)).toEqual(before)
  return res.body
}

const raceOn = async (orderId: string, sends: (() => Promise<Answer>)[]) => {
  let sent: Promise<Answer>[] = []
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${orderId}::uuid FOR UPDATE`
    sent = sends.map((send) => send())
    await waitUntilBlocked(sends.length)
  })
  return Promise.all(sent)
}
const statusesOf = (answers: { status: number }[]) => answers.map(({ status }) => status).sort()

describe("แก้เนื้อหา", () => {
  it("แก้จำนวนและวันรับ ยอดค้างถูกต้อง รายการเดิมราคาไม่เปลี่ยนแม้สินค้าขึ้นราคาแล้ว", async () => {
    const sku = await createSku(9)
    const id = await create({ items: [skuItem(sku.id), customItem()] }, { receivedAmount: "850" })
    await prisma.productSku.update({ where: { id: sku.id }, data: { price: "999" } })
    const before = await snapshot(id)

    const saved = await editOk(id, (body) => ({
      ...withQuantity(5)(body),
      dueAt: "2099-02-01T03:30:00.000Z",
    }))

    const after = await detail(id)
    expect(saved).toEqual({ id, status: "PENDING", updatedAt: after.updatedAt })
    expect(new Date(after.updatedAt).getTime()).toBeGreaterThan(before.updatedAt.getTime())
    expect(after.dueAt).toBe("2099-02-01T03:30:00.000Z")
    expect(after.items.map((i: Body) => [i.id, i.unitPrice, i.quantity, i.lineTotal])).toEqual([
      [before.items[0].id, "350.00", 5, "1750.00"],
      [before.items[1].id, "1000.00", 1, "1000.00"],
    ])
    expect(after.money).toMatchObject({
      itemsTotal: "2750.00",
      total: "2750.00",
      netReceived: "850.00",
      outstanding: "1900.00",
      amountToReturn: "0.00",
    })
    expect(after.activities[0]).toMatchObject({
      type: "EDITED",
      createdBy: { id: staff.userId },
      note: "CHOC-1: จำนวน 2 เป็น 5\nวันรับ: 15/01/2099 16:00 เป็น 01/02/2099 10:30\nยอดรวม: ฿1700.00 เป็น ฿2750.00",
    })
  })

  it("ยอดลดต่ำกว่าเงินที่รับแล้ว บันทึกได้และแสดงเงินที่ต้องคืน รายการเงินไม่เปลี่ยน", async () => {
    const id = await create({ payment: { method: "CASH", amount: "1000" } })
    const before = await snapshot(id)
    await editOk(id, (body) => ({ items: [{ ...body.items[0], unitPrice: "600" }] }))
    expect((await detail(id)).money).toMatchObject({
      total: "600.00",
      outstanding: "0.00",
      amountToReturn: "400.00",
    })
    const after = await snapshot(id)
    expect(after.payments).toEqual(before.payments)
    expect(after.receivedAmount).toEqual(before.receivedAmount)
  })

  it("เพิ่ม ลบ และแก้รายการพร้อมกัน ลำดับตามที่ส่ง", async () => {
    const [a, b] = [await createSku(1, "A"), await createSku(1, "B")]
    const id = await create({ items: [skuItem(a.id), customItem()] })
    const [, cake] = (await snapshot(id)).items

    await editOk(id, (body) => ({
      items: [skuItem(b.id, { quantity: 1 }), { ...body.items[1], cakeMessage: "HBD" }],
    }))

    const { items } = await snapshot(id)
    expect(items.map((i) => [i.name, i.skuId, i.cakeMessage, i.sortOrder])).toEqual([
      ["B", b.id, null, 0],
      ["เค้กวันเกิด", null, "HBD", 1],
    ])
    expect(items[1].id).toBe(cake.id)
    expect((await editsOf(id))[0].note).toBe(
      "ลบA ฿350.00 × 2\nเค้กสั่งทำรายการที่ 2: แก้ข้อความบนเค้ก\nเพิ่มB ฿350.00 × 1\nยอดรวม: ฿1700.00 เป็น ฿1350.00",
    )
  })

  it("ไม่ได้แก้อะไร ไม่เขียนอะไร", async () => {
    const customer = await createCustomer()
    const sku = await createSku(1)
    const id = await create({
      ...delivery(customer.id),
      items: [skuItem(sku.id), customItem({ details: "ก", imagePaths: [imagePath()] })],
      discount: "10",
      discountReason: "ก",
    })
    const before = await snapshot(id)
    await editOk(id, {})
    expect(await snapshot(id)).toEqual(before)
  })

  it("เปลี่ยนเป็นรับที่ร้านแล้วไม่เหลือที่อยู่ ค่าส่ง และเหตุผลของส่วนลดที่เอาออก", async () => {
    const customer = await createCustomer()
    const id = await create({ ...delivery(customer.id), discount: "10", discountReason: "ก" })
    await put(id, {
      updatedAt: (await formBody(id)).updatedAt,
      channel: "PHONE",
      fulfillment: "PICKUP",
      customerId: customer.id,
      dueAt: DUE,
      items: (await formBody(id)).items,
    })
    expect(await snapshot(id)).toMatchObject({
      channel: "PHONE",
      fulfillment: "PICKUP",
      customerName: "สมใจ",
      recipientName: null,
      recipientPhone: null,
      address: null,
      postalCode: null,
      discountReason: null,
    })
    expect((await detail(id)).money).toMatchObject({ deliveryFee: "0.00", total: "1000.00" })
  })

  it("วันรับเดิมที่ผ่านไปแล้วยังเก็บไว้ได้ แต่เปลี่ยนเป็นวันที่ผ่านไปแล้วไม่ได้", async () => {
    const dueAt = new Date(Date.now() - 3 * DAY)
    const id = await create({}, { dueAt })
    await editOk(id, withQuantity(2))
    expect((await snapshot(id)).dueAt).toEqual(dueAt)

    const send = () => edit(id, { dueAt: new Date(Date.now() - 2 * DAY).toISOString() })
    expect((await refused(id, send, 400)).errors?.[0].field).toBe("dueAt")
  })

  it("ส่วนลดเกินรายการ ช่องเกิน และข้อมูลไม่ครบ ตอบ 400", async () => {
    const id = await create()
    await refused(id, () => edit(id, { discount: "1000.01", discountReason: "ก" }), 400)
    await refused(id, () => edit(id, { discount: "1" }), 400)
    await refused(id, () => edit(id, { items: [] }), 400)
    await refused(id, () => edit(id, { payment: { method: "CASH", amount: "1" } }), 400)
    await refused(id, () => edit(id, { requestId: randomUUID() }), 400)
    await refused(id, () => edit(id, { updatedAt: undefined }), 400)
  })

  it("ไม่พบออเดอร์ตอบ 404", async () => {
    const id = await create()
    expect((await put(randomUUID(), await formBody(id))).status).toBe(404)
  })
})

describe("ใครแก้ได้ในสถานะไหน", () => {
  const allowed: Record<OrderStatus, UserRole[]> = {
    PENDING: ["ADMIN", "MANAGER", "STAFF"],
    CONFIRMED: ["ADMIN", "MANAGER", "STAFF"],
    IN_PRODUCTION: ["ADMIN", "MANAGER"],
    READY: [],
    COMPLETED: [],
    CANCELLED: [],
  }

  it.each(Object.values(OrderStatus))("%s", async (status) => {
    for (const role of ["ADMIN", "MANAGER", "STAFF"] as const) {
      const id = await create({}, { status })
      const { editing } = await detail(id, sessions[role])
      const isAllowed = allowed[status].includes(role)

      if (["COMPLETED", "CANCELLED"].includes(status)) expect(editing).toBeNull()
      else {
        expect(editing).toEqual({
          isAllowed,
          blocker: isAllowed ? null : expect.stringMatching(/ผู้จัดการ/),
        })
      }
      const send = () => edit(id, withQuantity(2), sessions[role])
      if (isAllowed) {
        expect((await send()).status).toBe(200)
        expect((await snapshot(id)).status).toBe(status)
      } else await refused(id, send, status === "IN_PRODUCTION" ? 403 : 409)
    }
  })

  it("ครัวแก้ไม่ได้", async () => {
    const id = await create()
    await refused(id, () => edit(id, withQuantity(2), sessions.KITCHEN), 403)
  })

  it("ข้อมูลลูกค้าถูกลบแล้ว แก้ไม่ได้", async () => {
    const customer = await createCustomer()
    const id = await create({ customerId: customer.id })
    await prisma.customer.update({
      where: { id: customer.id },
      data: { phone: null, deletedAt: new Date() },
    })
    expect((await detail(id)).editing).toBeNull()
    const { message } = await refused(id, () => edit(id, withQuantity(2)), 409)
    expect(message).toMatch(/ถูกลบแล้ว/)
  })
})

describe("มัดจำหลังแก้", () => {
  it("ยอดเพิ่มจนมัดจำไม่ครบ สถานะไม่ถอยกลับ แต่บอกยอดที่ขาด", async () => {
    const id = await create({}, { status: "CONFIRMED", receivedAmount: "500" })
    expect((await detail(id)).money.depositMissing).toBe("0.00")
    await editOk(id, withQuantity(3))
    expect(await detail(id)).toMatchObject({
      status: "CONFIRMED",
      money: { total: "3000.00", depositMissing: "1000.00" },
    })
  })
})

describe("สินค้าในรายการ", () => {
  it("รายการใหม่ใช้ราคาปัจจุบัน ราคาเปลี่ยนหรือปิดขายตอบ 409 แบบเดียวกับตอนสร้าง", async () => {
    const id = await create()
    const changed = await createSku(1, "A")
    const closed = await createSku(1, "B")
    await prisma.productSku.update({ where: { id: changed.id }, data: { price: "360" } })
    await prisma.productSku.update({ where: { id: closed.id }, data: { status: "INACTIVE" } })

    const add = (body: EditBody) => ({
      items: [...body.items, skuItem(changed.id), skuItem(closed.id)],
    })
    const { data } = await refused(id, () => edit(id, add), 409)
    expect(data.items).toEqual([
      { index: 1, skuId: changed.id, reason: "PRICE_CHANGED", currentPrice: "360.00" },
      { index: 2, skuId: closed.id, reason: "INACTIVE", currentPrice: "350.00" },
    ])
  })

  it.each<[string, string, (sku: { id: string; productId: string }) => Promise<unknown>]>([
    [
      "SKU ปิดขาย",
      "INACTIVE",
      ({ id }) => prisma.productSku.update({ where: { id }, data: { status: "INACTIVE" } }),
    ],
    [
      "สินค้าปิดขาย",
      "INACTIVE",
      ({ productId }) =>
        prisma.product.update({ where: { id: productId }, data: { status: "INACTIVE" } }),
    ],
    [
      "SKU ถูกลบ",
      "DELETED",
      ({ id }) => prisma.productSku.update({ where: { id }, data: { deletedAt: new Date() } }),
    ],
  ])("%s: รายการเดิมเก็บไว้และลดจำนวนได้ในราคาเดิม แต่เพิ่มไม่ได้", async (_label, reason, close) => {
    const sku = await createSku(9)
    const id = await create({ items: [skuItem(sku.id, { quantity: 3 })] })
    await close(sku)

    expect((await detail(id)).items[0].sale).toMatchObject({ maxQuantity: 3 })
    await editOk(id, { instructions: "โทรก่อน" })
    const { data } = await refused(id, () => edit(id, withQuantity(4)), 409)
    expect(data.items).toMatchObject([{ index: 0, skuId: sku.id, reason }])
    await editOk(id, withQuantity(2))
    expect((await detail(id)).money.total).toBe("700.00")
  })

  it("บอกของที่เหลือโดยไม่นับยอดจองของออเดอร์นี้เอง เฉพาะตอนที่ยังแก้ได้", async () => {
    const sku = await createSku(10)
    const id = await create({
      items: [skuItem(sku.id), skuItem(sku.id, { quantity: 1 }), customItem()],
    })
    await create({ items: [skuItem(sku.id, { quantity: 4 })] })
    const salesOf = async () => (await detail(id)).items.map(({ sale }: Body) => sale)

    const sale = { available: 6, maxQuantity: null, canChange: false }
    expect(await salesOf()).toEqual([sale, sale, null])
    await prisma.order.update({ where: { id }, data: { status: "READY" } })
    expect(await salesOf()).toEqual([null, null, null])
  })

  it("รายการของออเดอร์อื่น ผิดประเภท หรือส่งซ้ำ ใช้ไม่ได้", async () => {
    const sku = await createSku(9)
    const items = [skuItem(sku.id), customItem()]
    const id = await create({ items })
    const other = await create({ items })
    const [foreignSku, foreignCake] = (await formBody(other)).items
    const [ownSku, ownCake] = (await formBody(id)).items

    for (const bad of [
      [foreignSku],
      [foreignCake],
      [{ ...ownCake, id: ownSku.id }],
      [{ ...ownSku, id: ownCake.id }],
      [ownSku, ownSku],
      [{ ...ownSku, unitPrice: "1" }],
    ]) {
      await refused(id, () => edit(id, { items: bad }), 400)
    }
    expect(await snapshot(other)).toMatchObject({ items: [{ quantity: 2 }, { quantity: 1 }] })
  })
})

describe("รูปตัวอย่าง", () => {
  const pathsOf = async (id: string) =>
    (await snapshot(id)).items.map(({ images }) =>
      [...images].sort((a, b) => a.sortOrder - b.sortOrder).map(({ path }) => path),
    )

  it("เพิ่ม ลบ และย้ายรูปไปเค้กอีกก้อน ลำดับตามที่ส่ง", async () => {
    const [a, b, c] = [imagePath(), imagePath(), imagePath()]
    const id = await create({ items: [customItem({ imagePaths: [a, b] }), customItem()] })
    await editOk(id, ({ items }) => ({
      items: [
        { ...items[0], imagePaths: [c, b] },
        { ...items[1], imagePaths: [a] },
      ],
    }))
    expect(await pathsOf(id)).toEqual([[c, b], [a]])

    await editOk(id, ({ items }) => ({ items: [items[1]] }))
    expect(await pathsOf(id)).toEqual([[a]])
    expect(await prisma.orderItemImage.count()).toBe(1)
  })

  it("รูปที่ออเดอร์อื่นใช้แล้วตอบ 409 และรูปเดิมยังอยู่", async () => {
    const [mine, used] = [imagePath(), imagePath()]
    await create({ items: [customItem({ imagePaths: [used] })] })
    const id = await create({ items: [customItem({ imagePaths: [mine] })] })
    const send = () => edit(id, ({ items }) => ({ items: [{ ...items[0], imagePaths: [used] }] }))
    await refused(id, send, 409)
    await refused(
      id,
      () => edit(id, ({ items }) => ({ items: [{ ...items[0], imagePaths: ["slips/x.webp"] }] })),
      400,
    )
  })
})

describe("เปลี่ยนลูกค้า", () => {
  it("คนเดิมใช้ชื่อและเบอร์ที่คัดลอกไว้ คนใหม่คัดลอกของล่าสุด", async () => {
    const customer = await createCustomer()
    const next = await createCustomer({ name: "ปิติ", phone: "0800000000" })
    const id = await create({ customerId: customer.id })
    await prisma.customer.update({ where: { id: customer.id }, data: { name: "ชื่อใหม่" } })

    await editOk(id, { instructions: "ก" })
    expect(await snapshot(id)).toMatchObject({ customerName: "สมใจ", customerPhone: PHONE })
    await editOk(id, { customerId: next.id })
    expect(await snapshot(id)).toMatchObject({
      customerId: next.id,
      customerName: "ปิติ",
      customerPhone: "0800000000",
    })
    await editOk(id, { customerId: undefined, customerName: "ป้าแดง" })
    expect(await snapshot(id)).toMatchObject({
      customerId: null,
      customerName: "ป้าแดง",
      customerPhone: null,
    })
    for (const { note } of await editsOf(id)) expect(note).not.toMatch(/ปิติ|ป้าแดง|สมใจ|08/)
  })

  it.each([
    ["ลูกค้าอีกคน", async () => ({ customerId: (await createNext()).id })],
    ["ลูกค้าหน้าร้าน", async () => ({ customerId: undefined, customerName: "ป้าแดง" })],
  ])("เปลี่ยนเป็น%s บันทึกภายในของคนเดิมถูกล้าง ลบคนเดิมแล้วจึงไม่เหลือ", async (_label, getNext) => {
    const from = await createCustomer()
    const id = await create({ customerId: from.id })
    const other = await create({ customerId: from.id }, { status: "COMPLETED" })
    for (const orderId of [id, id, other]) expect((await sendNote(orderId)).status).toBe(201)

    await editOk(id, await getNext())

    expect(await notesOf(id)).toEqual([null, null])
    expect(await notesOf(other)).toEqual(["สมใจแพ้ถั่ว"])
    expect((await editsOf(id))[0].note).toMatch(/\nล้างบันทึกภายในของลูกค้าเดิม\nยอดรวม/)
    await manager.agent
      .delete(`/api/v1/customers/${from.id}`)
      .send({ shownOrderIds: [other] })
      .expect(204)
    const { activities } = await snapshot(id)
    expect(JSON.stringify(activities)).not.toMatch(/สมใจ/)
  })

  it("ไม่ได้เปลี่ยนลูกค้า หรือเดิมเป็นลูกค้าหน้าร้าน บันทึกภายในยังอยู่", async () => {
    const customer = await createCustomer()
    const id = await create({ customerId: customer.id })
    await sendNote(id)
    await editOk(id, { channel: "PHONE" })
    expect(await notesOf(id)).toEqual(["สมใจแพ้ถั่ว"])

    const walkIn = await create()
    await sendNote(walkIn)
    await editOk(walkIn, { customerId: customer.id, customerName: undefined })
    expect(await notesOf(walkIn)).toEqual(["สมใจแพ้ถั่ว"])
    for (const orderId of [id, walkIn]) {
      expect((await editsOf(orderId))[0].note).not.toMatch(/ล้างบันทึก/)
    }
  })

  it("ไม่มีบันทึกให้ล้าง ประวัติไม่บอกว่าล้าง และส่งซ้ำไม่ล้างบันทึกของลูกค้าใหม่", async () => {
    const [from, to] = [await createCustomer(), await createNext()]
    const id = await create({ customerId: from.id })
    const body = { ...(await formBody(id)), customerId: to.id }
    expect((await put(id, body)).status).toBe(200)
    expect((await editsOf(id))[0].note).not.toMatch(/ล้างบันทึก/)

    await sendNote(id)
    const before = await snapshot(id)
    expect((await put(id, body)).status).toBe(200)
    expect(await snapshot(id)).toEqual(before)
  })

  it("บันทึกจากหน้าที่ยังแสดงลูกค้าเดิมตอบ 409 และไม่ไปอยู่กับลูกค้าใหม่", async () => {
    const [from, to] = [await createCustomer(), await createNext()]
    const id = await create({ customerId: from.id })
    await editOk(id, { customerId: to.id })

    for (const shownCustomerId of [from.id, null]) {
      const res = await sendNote(id, shownCustomerId)
      expect(res.status).toBe(409)
      expect(res.body.message).toContain("ลูกค้าของออเดอร์นี้เพิ่งถูกเปลี่ยน")
    }
    expect(await notesOf(id)).toEqual([])
    expect((await sendNote(id, to.id)).status).toBe(201)
  })

  it("บันทึกจากหน้าที่แสดงลูกค้า แต่ออเดอร์กลายเป็นลูกค้าหน้าร้านแล้ว ตอบ 409", async () => {
    const from = await createCustomer()
    const id = await create()
    expect((await sendNote(id, from.id)).status).toBe(409)
    expect(await notesOf(id)).toEqual([])
  })

  it("ลูกค้าที่ถูกลบหรือไม่มีอยู่ ตอบ 404", async () => {
    const id = await create()
    const erased = await createCustomer({ phone: null, deletedAt: new Date() })
    for (const customerId of [erased.id, randomUUID()]) {
      await refused(id, () => edit(id, { customerId, customerName: undefined }), 404)
    }
  })
})

describe("เวอร์ชันและการส่งซ้ำ", () => {
  it("ส่งซ้ำหลังคำตอบหาย ได้ผลเดิมและไม่เขียนซ้ำ แม้มีคนแก้หรือเปลี่ยนสถานะต่อแล้ว", async () => {
    const id = await create()
    const body = { ...(await formBody(id)), channel: "PHONE" }
    const first = await put(id, body)
    expect(first.status).toBe(200)
    const before = await snapshot(id)
    expect((await put(id, body)).body).toEqual(first.body)
    expect(await snapshot(id)).toEqual(before)

    await editOk(id, { instructions: "ก" }, otherStaff)
    await prisma.order.update({ where: { id }, data: { status: "COMPLETED" } })
    const later = await snapshot(id)
    const again = await put(id, body)
    expect(again.status).toBe(200)
    expect(again.body.data).toMatchObject({ status: "COMPLETED" })
    expect(await snapshot(id)).toEqual(later)
  })

  it("คนอื่นส่งเนื้อหาเดียวกัน หรือคนเดิมส่งเนื้อหาอื่นจากเวอร์ชันเก่า ตอบ 409", async () => {
    const id = await create()
    const body = { ...(await formBody(id)), channel: "PHONE" }
    expect((await put(id, body)).status).toBe(200)
    const other = await refused(id, () => put(id, body, otherStaff), 409)
    expect(other.errors?.[0].field).toBe("updatedAt")
    await refused(id, () => put(id, { ...body, channel: "OTHER" }), 409)
  })

  it("เปลี่ยนสถานะไปแล้วตอบ 409 ส่วนการรับเงินและบันทึกไม่ทำให้เวอร์ชันเก่า", async () => {
    const id = await create()
    const body = { ...(await formBody(id)), channel: "PHONE" }
    await staff.agent
      .post("/api/v1/payments")
      .send({ requestId: randomUUID(), orderId: id, method: "CASH", amount: "500" })
      .expect(201)
    expect((await sendNote(id)).status).toBe(201)
    expect((await put(id, body)).status).toBe(200)

    const stale = { ...(await formBody(id)), channel: "OTHER" }
    const { from, updatedAt } = { from: "PENDING", updatedAt: stale.updatedAt }
    await staff.agent
      .post(`${PATH}/${id}/status`)
      .send({ from, updatedAt, to: "CONFIRMED" })
      .expect(200)
    await refused(id, () => put(id, stale), 409)
  })

  it("การแก้ไขมาก่อน คำขอเปลี่ยนสถานะจากเวอร์ชันเก่าไม่ถูกนับเป็นการส่งซ้ำ", async () => {
    const id = await create({}, { receivedAmount: "1000" })
    const old = { from: "PENDING", updatedAt: (await formBody(id)).updatedAt, to: "CONFIRMED" }
    await editOk(id, { channel: "PHONE" })
    const change = (body: Body) => staff.agent.post(`${PATH}/${id}/status`).send(body)
    await change({ ...old, updatedAt: (await formBody(id)).updatedAt }).expect(200)
    await change(old).expect(409)
  })
})

describe("คำขอพร้อมกัน", () => {
  it("สองคนแก้พร้อมกัน สำเร็จคนเดียว", async () => {
    const id = await create()
    const body = await formBody(id)
    const answers = await raceOn(id, [
      () => put(id, { ...body, channel: "PHONE" }),
      () => put(id, { ...body, channel: "OTHER" }, otherStaff),
    ])
    expect(statusesOf(answers)).toEqual([200, 409])
    expect(await editsOf(id)).toHaveLength(1)
  })

  it("คำขอเดิมสองครั้งพร้อมกัน แก้ครั้งเดียวและได้คำตอบเดียวกัน", async () => {
    const id = await create()
    const body = { ...(await formBody(id)), items: [customItem(), customItem()] }
    const [a, b] = await raceOn(id, [() => put(id, body), () => put(id, body)])
    expect([a.status, b.status]).toEqual([200, 200])
    expect(a.body).toEqual(b.body)
    expect(await editsOf(id)).toHaveLength(1)
    expect((await snapshot(id)).items).toHaveLength(2)
  })

  it("แก้สวนกับพร้อมส่ง ตัดสต็อกตามเนื้อหาที่เห็น หรือไม่ก็แก้ไม่ได้", async () => {
    const sku = await createSku(9)
    const id = await create({ items: [skuItem(sku.id)] }, { status: "CONFIRMED" })
    const body = await formBody(id)
    const answers = await raceOn(id, [
      () => put(id, { ...body, ...withQuantity(5)(body) }),
      () =>
        staff.agent
          .post(`${PATH}/${id}/status`)
          .send({ from: "CONFIRMED", updatedAt: body.updatedAt, to: "READY" })
          .then((res) => res as Answer),
    ])
    expect(statusesOf(answers)).toEqual([200, 409])
    const { status, items } = await snapshot(id)
    const { stock } = await prisma.productSku.findUniqueOrThrow({ where: { id: sku.id } })
    expect([status, items[0].quantity, stock]).toEqual(
      answers[0].status === 200 ? ["CONFIRMED", 5, 9] : ["READY", 2, 7],
    )
  })

  it("แก้พร้อมรับเงิน ยอดค้างคิดจากทั้งสองอย่าง", async () => {
    const id = await create()
    const body = await formBody(id)
    const answers = await raceOn(id, [
      () => put(id, { ...body, ...withQuantity(2)(body) }),
      () =>
        staff.agent
          .post("/api/v1/payments")
          .send({ requestId: randomUUID(), orderId: id, method: "CASH", amount: "1000" })
          .then((res) => res as Answer),
    ])
    expect(statusesOf(answers)).toEqual([200, 201])
    expect((await detail(id)).money).toMatchObject({ total: "2000.00", outstanding: "1000.00" })
  })

  it("ย้ายไปหาลูกค้าที่กำลังถูกลบ ไม่เหลือออเดอร์ที่ยังไม่จบของลูกค้าที่ลบแล้ว", async () => {
    const [from, to] = [
      await createCustomer(),
      await createCustomer({ name: "ปิติ", phone: "0800000000" }),
    ]
    const id = await create({ customerId: from.id })
    const body = { ...(await formBody(id)), customerId: to.id }
    let sent: Promise<{ status: number }[]> | undefined
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM customer WHERE id = ${to.id}::uuid FOR UPDATE`
      const erase = manager.agent.delete(`/api/v1/customers/${to.id}`).then((res) => res)
      await waitUntilBlocked(1)
      const moved = put(id, body)
      await waitUntilBlocked(2)
      sent = Promise.all([erase, moved])
    })
    const [erase, moved] = await sent!
    expect([
      [204, 404],
      [409, 200],
    ]).toContainEqual([erase.status, moved.status])
    const { customerId } = await snapshot(id)
    expect(customerId).toBe(moved.status === 200 ? to.id : from.id)
  })

  it("บันทึกที่รอลูกค้าเดิมอยู่ระหว่างที่ออเดอร์ย้ายไปลูกค้าใหม่ ไม่ถูกเพิ่ม", async () => {
    const [from, to] = [
      await createCustomer(),
      await createCustomer({ name: "ปิติ", phone: "0800000000" }),
    ]
    const id = await create({ customerId: from.id })
    let sent: ReturnType<typeof sendNote>
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM customer WHERE id = ${from.id}::uuid FOR UPDATE`
      sent = sendNote(id)
      await waitUntilBlocked()
      await tx.order.update({ where: { id }, data: { customerId: to.id, status: "COMPLETED" } })
      await tx.customer.update({
        where: { id: to.id },
        data: { phone: null, deletedAt: new Date() },
      })
    })
    expect((await sent!).status).toBe(409)
    expect(await prisma.orderActivity.count({ where: { orderId: id, type: "NOTE" } })).toBe(0)
  })

  it.each([
    ["บันทึกมาก่อน", true],
    ["เปลี่ยนลูกค้ามาก่อน", false],
  ])("เพิ่มบันทึกพร้อมกับเปลี่ยนลูกค้า (%s) ข้อความเรื่องลูกค้าเดิมไม่เหลือ", async (_label, isNoteFirst) => {
    const [from, to] = [await createCustomer(), await createNext()]
    const id = await create({ customerId: from.id })
    const body = { ...(await formBody(id)), customerId: to.id }
    const sends = [() => sendNote(id), () => put(id, body)]
    let sent: Promise<Answer>[] = []
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${id}::uuid FOR UPDATE`
      for (const send of isNoteFirst ? sends : sends.toReversed()) {
        sent.push(send())
        await waitUntilBlocked(sent.length)
      }
    })
    const statuses = (await Promise.all(sent)).map(({ status }) => status)
    expect(statuses).toEqual(isNoteFirst ? [201, 200] : [200, 409])
    expect(await notesOf(id)).toEqual(isNoteFirst ? [null] : [])
  })

  it("ล็อกลูกค้า ออเดอร์ แล้ว SKU ตามลำดับ คำขอที่รออยู่จึงไม่ถืออะไรที่คนอื่นต้องใช้ต่อ", async () => {
    const customer = await createCustomer()
    const sku = await createSku(9)
    const id = await create()
    const body = await formBody(id)
    let sent: Promise<Answer> | undefined
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM customer WHERE id = ${customer.id}::uuid FOR UPDATE`
      sent = put(id, {
        ...body,
        customerId: customer.id,
        customerName: undefined,
        customerPhone: undefined,
        items: [skuItem(sku.id)],
      })
      await waitUntilBlocked()
      // ถ้าการแก้ถือแถวไหนไว้ก่อนลูกค้า บรรทัดนี้จะรอกันเป็นวง
      await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${id}::uuid FOR UPDATE`
      await tx.$queryRaw`SELECT id FROM product_sku WHERE id = ${sku.id}::uuid FOR UPDATE`
    })
    expect((await sent!).status).toBe(200)
  })

  it("แก้ สร้าง เพิ่มบันทึก รับเงิน เปลี่ยนสถานะ และลบลูกค้าสวนกัน ไม่รอกันเป็นวง", async () => {
    const skus = [await createSku(500, "A"), await createSku(500, "B"), await createSku(500, "C")]
    const lines = skus.map(({ id }) => skuItem(id, { quantity: 1 }))
    const [a, b] = [
      await createCustomer(),
      await createCustomer({ name: "ปิติ", phone: "0800000000" }),
    ]
    const send = (method: "post" | "delete", path: string, body: Body = {}) =>
      manager.agent[method](`/api/v1${path}`)
        .send(body)
        .then((res) => res as Answer)

    const noteBody = (customerId: string) => ({ requestId: randomUUID(), note: "ก", customerId })

    // ระหว่างที่สองออเดอร์สลับลูกค้ากัน อาจมีช่วงที่ a ไม่มีออเดอร์ค้างและลบได้ ใบนี้ไม่ถูกย้าย การลบจึงได้ 409 เสมอ
    await create({ customerId: a.id })

    for (let round = 0; round < 4; round++) {
      const first = await create({ customerId: a.id, items: lines }, { receivedAmount: "1050" })
      const second = await create({ customerId: b.id, items: [...lines].reverse() })
      const cut = await create({ customerId: b.id, items: lines }, { status: "CONFIRMED" })
      const [one, two, ready] = [await formBody(first), await formBody(second), await formBody(cut)]
      const raised = (body: EditBody) => body.items.map((item) => ({ ...item, quantity: 2 }))

      const answers = await Promise.all([
        // สลับลูกค้ากันพร้อมกัน
        put(first, { ...one, customerId: b.id, items: [...raised(one), ...lines] }),
        put(second, { ...two, customerId: a.id, items: raised(two).reverse() }),
        send("post", `/orders/${first}/notes`, noteBody(a.id)),
        send("post", `/orders/${second}/notes`, noteBody(b.id)),
        send("post", "/payments", {
          requestId: randomUUID(),
          orderId: second,
          method: "CASH",
          amount: "1050",
        }),
        send("post", `/orders/${cut}/status`, {
          from: "CONFIRMED",
          updatedAt: ready.updatedAt,
          to: "READY",
        }),
        send("post", "/orders", createBody({ customerId: a.id, items: [...lines].reverse() })),
        send("delete", `/customers/${a.id}`),
      ])
      const [edit1, edit2, note1, note2, ...others] = answers.map(({ status }) => status)
      expect([edit1, edit2, ...others]).toEqual([200, 200, 201, 200, 201, 409])
      // ลูกค้าเปลี่ยนระหว่างที่บันทึกรออยู่ได้ แต่ต้องไม่รอกันเป็นวงจนตอบ 500
      for (const note of [note1, note2]) expect([201, 409]).toContain(note)
    }
  }, 30_000)
})
