import { randomUUID } from "node:crypto"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { OrderStatus, Prisma } from "../generated/prisma/client"
import { storageBucket } from "../src/lib/image-storage"
import { TRANSITIONS } from "../src/modules/order/order.status"
import { createSku, login, prisma, resetShop } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Body = Record<string, unknown>
type Step = { to: OrderStatus; isAllowed: boolean; blockers: string[]; notices: string[] }

const PATH = "/api/v1/production/orders"
const NOT_FOUND = "ไม่พบใบงานนี้ ออเดอร์อาจถูกยกเลิกหรือเปลี่ยนสถานะไปแล้ว"
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

let staff: Session
let manager: Session
let kitchen: Session

// ไม่มีเทสต์ไหนเรียก Supabase จริง
const storage = Object.getPrototypeOf(storageBucket("order-files")) as ReturnType<
  typeof storageBucket
>
const signedUrl = (path: string) => `https://storage.test/${path}?token=t`

beforeAll(async () => {
  staff = await login("STAFF")
  manager = await login("MANAGER")
  kitchen = await login("KITCHEN")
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

/** 00:00 ของวันนี้ตามเวลาไทย คำนวณแยกจากโค้ดที่ทดสอบ */
const today = () => {
  const day = new Date(Date.now() + 7 * HOUR).toISOString().slice(0, 10)
  return new Date(`${day}T00:00:00+07:00`)
}
const after = (ms: number) => new Date(today().getTime() + ms)

type Line = { sku?: { id: string; sku: string }; quantity: number }

/** บรรทัดที่ไม่มี sku คือเค้กสั่งทำ */
const seedOrder = (
  lines: Line[] = [{ quantity: 1 }],
  data: Partial<Prisma.OrderUncheckedCreateInput> = {},
) =>
  prisma.order.create({
    data: {
      requestId: randomUUID(),
      status: "CONFIRMED",
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: after(12 * HOUR),
      itemsTotal: "1000",
      total: "1000",
      createdById: staff.userId,
      items: {
        create: lines.map(({ sku, quantity }, sortOrder) => ({
          type: sku ? ("SKU" as const) : ("CUSTOM" as const),
          skuId: sku?.id,
          skuCode: sku?.sku,
          name: "เค้ก",
          unitPrice: "1",
          quantity,
          sortOrder,
        })),
      },
      ...data,
    },
  })

const list = async (query: Body = {}, session = kitchen) =>
  (await session.agent.get(PATH).query(query).expect(200)).body
const idsOf = async (query: Body = {}) =>
  (await list(query)).data.map(({ id }: { id: string }) => id)
const detail = async (id: string, session = kitchen) =>
  (await session.agent.get(`${PATH}/${id}`).expect(200)).body.data
const stepOf = async (id: string, to: OrderStatus, session = kitchen): Promise<Step> =>
  (await detail(id, session)).steps.find((step: Step) => step.to === to)

const post = (id: string, body: Body, session = kitchen) =>
  session.agent.post(`${PATH}/${id}/status`).send(body)
/** ค่าที่หน้าใบงานเห็นตอนนี้ */
const versionOf = async (id: string) => {
  const { status, updatedAt } = await prisma.order.findUniqueOrThrow({ where: { id } })
  return { from: status, updatedAt: updatedAt.toISOString() }
}
const change = async (id: string, to: OrderStatus, session = kitchen) =>
  post(id, { ...(await versionOf(id)), to }, session)

const stockOf = async (id: string) =>
  (await prisma.productSku.findUniqueOrThrow({ where: { id } })).stock
const snapshot = async (id: string) => ({
  order: await prisma.order.findUnique({ where: { id } }),
  activities: await prisma.orderActivity.findMany({ where: { orderId: id } }),
  movements: await prisma.stockMovement.findMany({ where: { orderId: id } }),
})

/** ค่าที่ครัวต้องไม่เห็น ไม่ว่าจะอยู่ในคำตอบแบบใด */
const SECRETS = {
  customerName: "ลูกค้าลับ",
  customerPhone: "0811111111",
  customerEmail: "secret@example.com",
  customerNote: "บันทึกลูกค้าลับ",
  recipientName: "ผู้รับลับ",
  recipientPhone: "0822222222",
  address: "ที่อยู่ลับ",
  postalCode: "10987",
  itemsTotal: "4321.09",
  discount: "321.09",
  discountReason: "ส่วนลดลับ",
  deliveryFee: "77.77",
  total: "4077.77",
  receivedAmount: "2345.67",
  skuPrice: "2100.55",
  cakePrice: "2220.54",
  internalNote: "บันทึกภายในลับ",
  editNote: "ราคาเปลี่ยนเป็น ฿4,077.77",
  slipPath: `slips/${randomUUID()}.webp`,
}
const expectNoSecrets = (value: unknown) => {
  const text = JSON.stringify(value)
  for (const [name, secret] of Object.entries(SECRETS)) {
    expect(text.includes(secret), `${name} หลุด`).toBe(false)
  }
}

/** ออเดอร์ที่มีข้อมูลครบทุกช่อง รวมทุกอย่างที่ครัวต้องไม่เห็น */
const seedFullOrder = async (sku: { id: string; sku: string }) => {
  const customer = await prisma.customer.create({
    data: {
      name: SECRETS.customerName,
      phone: SECRETS.customerPhone,
      email: SECRETS.customerEmail,
      note: SECRETS.customerNote,
      allergies: "ถั่ว",
    },
  })
  const editedAt = new Date("2026-06-02T03:00:00.000Z")
  const paths = [`references/${randomUUID()}.webp`, `references/${randomUUID()}.webp`]
  const order = await prisma.order.create({
    data: {
      requestId: randomUUID(),
      status: "IN_PRODUCTION",
      channel: "PHONE",
      customerId: customer.id,
      customerName: SECRETS.customerName,
      customerPhone: SECRETS.customerPhone,
      fulfillment: "DELIVERY",
      dueAt: after(12 * HOUR),
      recipientName: SECRETS.recipientName,
      recipientPhone: SECRETS.recipientPhone,
      address: SECRETS.address,
      postalCode: SECRETS.postalCode,
      itemsTotal: SECRETS.itemsTotal,
      discount: SECRETS.discount,
      discountReason: SECRETS.discountReason,
      deliveryFee: SECRETS.deliveryFee,
      total: SECRETS.total,
      receivedAmount: SECRETS.receivedAmount,
      allergyNote: "ไม่ใส่นม",
      instructions: "ขอเทียน 5 เล่ม",
      createdById: staff.userId,
      items: {
        create: [
          {
            type: "CUSTOM",
            name: "เค้กวันเกิด",
            details: "2 ปอนด์ สีชมพู",
            cakeMessage: "สุขสันต์วันเกิด",
            unitPrice: SECRETS.cakePrice,
            quantity: 1,
            sortOrder: 0,
            images: { create: paths.map((path, sortOrder) => ({ path, sortOrder })) },
          },
          {
            type: "SKU",
            skuId: sku.id,
            skuCode: sku.sku,
            name: "คุกกี้",
            variantLabel: "กล่องเล็ก",
            unitPrice: SECRETS.skuPrice,
            quantity: 2,
            sortOrder: 1,
          },
        ],
      },
      activities: {
        create: [
          { type: "NOTE", note: SECRETS.internalNote, createdById: staff.userId },
          {
            type: "EDITED",
            note: SECRETS.editNote,
            createdById: staff.userId,
            createdAt: new Date("2026-06-01T03:00:00.000Z"),
          },
          {
            type: "EDITED",
            note: SECRETS.editNote,
            createdById: staff.userId,
            createdAt: editedAt,
          },
        ],
      },
      payments: {
        create: {
          requestId: randomUUID(),
          kind: "RECEIPT",
          method: "TRANSFER",
          status: "CONFIRMED",
          amount: SECRETS.receivedAmount,
          slipPath: SECRETS.slipPath,
          createdById: staff.userId,
        },
      },
    },
  })
  return { order, editedAt, paths }
}

describe("ข้อมูลที่ครัวเห็น", () => {
  it("รายการมีเฉพาะช่องที่ใช้ทำเค้ก", async () => {
    const { order, editedAt } = await seedFullOrder(await createSku(5))

    const body = await list()

    expect(body).toEqual({
      data: [
        {
          id: order.id,
          number: order.number,
          status: "IN_PRODUCTION",
          dueAt: order.dueAt.toISOString(),
          fulfillment: "DELIVERY",
          hasAllergy: true,
          editedAt: editedAt.toISOString(),
          imageCount: 2,
          items: [
            {
              type: "CUSTOM",
              name: "เค้กวันเกิด",
              variantLabel: null,
              quantity: 1,
              cakeMessage: "สุขสันต์วันเกิด",
              components: [],
            },
            {
              type: "SKU",
              name: "คุกกี้",
              variantLabel: "กล่องเล็ก",
              quantity: 2,
              cakeMessage: null,
              components: [],
            },
          ],
        },
      ],
      meta: { total: 1 },
    })
    expectNoSecrets(body)
    expect(storage.createSignedUrls).not.toHaveBeenCalled()
  })

  it("ใบงานมีรายละเอียด การแพ้ คำขอพิเศษ และรูป แต่ไม่มีเงินหรือข้อมูลลูกค้า", async () => {
    const { order, editedAt, paths } = await seedFullOrder(await createSku(5))

    const data = await detail(order.id)

    expect(data).toEqual({
      id: order.id,
      number: order.number,
      status: "IN_PRODUCTION",
      dueAt: order.dueAt.toISOString(),
      fulfillment: "DELIVERY",
      hasAllergy: true,
      editedAt: editedAt.toISOString(),
      imageCount: 2,
      updatedAt: order.updatedAt.toISOString(),
      customerAllergies: "ถั่ว",
      allergyNote: "ไม่ใส่นม",
      instructions: "ขอเทียน 5 เล่ม",
      items: [
        {
          type: "CUSTOM",
          name: "เค้กวันเกิด",
          variantLabel: null,
          quantity: 1,
          cakeMessage: "สุขสันต์วันเกิด",
          components: [],
          details: "2 ปอนด์ สีชมพู",
          images: paths.map((path) => ({
            path,
            url: signedUrl(path),
            smallUrl: signedUrl(path.replace(".webp", "-sm.webp")),
          })),
        },
        {
          type: "SKU",
          name: "คุกกี้",
          variantLabel: "กล่องเล็ก",
          quantity: 2,
          cakeMessage: null,
          components: [],
          details: null,
          images: [],
        },
      ],
      steps: [
        {
          to: "READY",
          isPrimary: true,
          isAllowed: true,
          blockers: [],
          notices: ["จะตัดสต็อก: คุกกี้ (กล่องเล็ก) CHOC-1 2 ชิ้น"],
        },
      ],
    })
    expectNoSecrets(data)
  })

  it("คำตอบตอนเปลี่ยนสถานะ ทั้งที่ไม่ผ่านและผ่าน ไม่มีข้อมูลที่ครัวต้องไม่เห็น", async () => {
    const sku = await createSku(0)
    const { order } = await seedFullOrder(sku)
    const seen = await versionOf(order.id)

    const short = await post(order.id, { ...seen, to: "READY" })
    const stale = await post(order.id, { ...seen, from: "CONFIRMED", to: "IN_PRODUCTION" })
    await prisma.productSku.update({ where: { id: sku.id }, data: { stock: 5 } })
    const done = await post(order.id, { ...seen, to: "READY" })

    expect([short.status, stale.status, done.status]).toEqual([409, 409, 200])
    expect(done.body.data).toEqual({
      id: order.id,
      status: "READY",
      updatedAt: (await versionOf(order.id)).updatedAt,
    })
    expectNoSecrets([short.body, stale.body, done.body])
  })

  it("storage ล่มยังเปิดใบงานได้ และ log ไม่มีข้อมูลที่ครัวต้องไม่เห็น", async () => {
    const { order } = await seedFullOrder(await createSku(5))
    vi.spyOn(storage, "createSignedUrls").mockRejectedValue(new Error("storage ล่ม"))
    const log = vi.spyOn(console, "error").mockImplementation(() => {})

    const { items } = await detail(order.id)

    expect(items[0].images).toHaveLength(2)
    expect(items[0].images[0]).toMatchObject({ url: null, smallUrl: null })
    expect(log).toHaveBeenCalledOnce()
    expectNoSecrets(log.mock.calls)
  })

  it("แพ้จากลูกค้าหรือจากออเดอร์อย่างเดียวก็ขึ้นว่ามีการแพ้", async () => {
    const customer = (allergies: string | null, phone: string) =>
      prisma.customer.create({ data: { name: "ก", phone, allergies } })
    const [allergic, fine] = [
      await customer("ถั่ว", "0800000001"),
      await customer(null, "0800000002"),
    ]
    const byCustomer = await seedOrder(undefined, { customerId: allergic.id })
    const byOrder = await seedOrder(undefined, { customerId: fine.id, allergyNote: "นม" })
    const none = await seedOrder(undefined, { customerId: fine.id })
    const walkIn = await seedOrder()

    const { data } = await list()
    const flags = data.map(({ id, hasAllergy }: Body) => [id, hasAllergy])
    expect(flags).toEqual([
      [byCustomer.id, true],
      [byOrder.id, true],
      [none.id, false],
      [walkIn.id, false],
    ])
    expect(await detail(walkIn.id)).toMatchObject({
      hasAllergy: false,
      customerAllergies: null,
      allergyNote: null,
      editedAt: null,
    })
  })
})

describe("รายการใบงาน", () => {
  it("แบ่งวันตามเวลาไทย และที่เลยกำหนดอยู่ในทุกมุมมอง", async () => {
    const at = async (ms: number) => (await seedOrder(undefined, { dueAt: after(ms) })).id
    const late = await at(-30 * DAY)
    const yesterday = await at(-1)
    const start = await at(0)
    const end = await at(DAY - 1)
    const tomorrow = await at(DAY)
    const lastDay = await at(7 * DAY - 1)
    const nextWeek = await at(7 * DAY)

    const due = [late, yesterday, start, end]
    expect(await idsOf()).toEqual(due)
    expect(await idsOf({ view: "today" })).toEqual(due)
    expect(await idsOf({ view: "week" })).toEqual([...due, tomorrow, lastDay])
    expect(await idsOf({ view: "all" })).toEqual([...due, tomorrow, lastDay, nextWeek])
  })

  it("ขึ้นเฉพาะยืนยันแล้วและกำลังผลิต เวลาเท่ากันเรียงตามเลขออเดอร์", async () => {
    const shown = []
    for (const status of [
      "PENDING",
      "IN_PRODUCTION",
      "CONFIRMED",
      "READY",
      "COMPLETED",
      "CANCELLED",
    ] as const) {
      const { id } = await seedOrder(undefined, { status })
      if (status === "IN_PRODUCTION" || status === "CONFIRMED") shown.push(id)
    }
    expect(await idsOf({ view: "all" })).toEqual(shown)
  })

  it("customOnly=true เหลือเฉพาะออเดอร์ที่มีเค้กสั่งทำอย่างน้อย 1 รายการ", async () => {
    const sku = await createSku(5)
    const shop = await seedOrder([{ sku, quantity: 1 }])
    const mixed = await seedOrder([{ sku, quantity: 1 }, { quantity: 1 }])

    const body = await list({ customOnly: "true" })
    expect(body.data.map(({ id }: Body) => id)).toEqual([mixed.id])
    expect(body.meta).toEqual({ total: 1 })
    expect(body.data[0].items).toHaveLength(2)
    expect(await idsOf({ customOnly: "false" })).toEqual([shop.id, mixed.id])
  })

  it("เกิน 100 ใบ ได้ 100 ใบที่ถึงกำหนดก่อน และบอกจำนวนจริง", async () => {
    const minutes = Array.from({ length: 103 }, (_, index) => 103 - index)
    await prisma.order.createMany({
      data: minutes.map((minute) => ({
        requestId: randomUUID(),
        status: "CONFIRMED" as const,
        channel: "STORE" as const,
        fulfillment: "PICKUP" as const,
        dueAt: after(minute * 60_000),
        itemsTotal: "0",
        total: "0",
        createdById: staff.userId,
      })),
    })

    const { data, meta } = await list()
    expect(meta).toEqual({ total: 103 })
    expect(data.map(({ dueAt }: Body) => dueAt)).toEqual(
      Array.from({ length: 100 }, (_, index) => after((index + 1) * 60_000).toISOString()),
    )
  })

  it("ตัวกรองที่ไม่รู้จักตอบ 400", async () => {
    await kitchen.agent.get(PATH).query({ view: "month" }).expect(400)
    await kitchen.agent.get(PATH).query({ customOnly: "maybe" }).expect(400)
  })
})

describe("เปิดใบงาน", () => {
  it("พร้อมส่งแล้วยังเปิดได้แต่ไม่มีขั้นถัดไป", async () => {
    const { id } = await seedOrder(undefined, { status: "READY" })
    expect((await detail(id)).steps).toEqual([])
  })

  it.each(["PENDING", "COMPLETED", "CANCELLED"] as const)("%s ตอบ 404", async (status) => {
    const { id } = await seedOrder(undefined, { status })
    const res = await kitchen.agent.get(`${PATH}/${id}`).expect(404)
    expect(res.body).toEqual({ message: NOT_FOUND })
  })

  it("ไม่มีออเดอร์นี้ตอบ 404 และ id ผิดรูปแบบตอบ 400", async () => {
    const res = await kitchen.agent.get(`${PATH}/${randomUUID()}`).expect(404)
    expect(res.body).toEqual({ message: NOT_FOUND })
    await kitchen.agent.get(`${PATH}/abc`).expect(400)
  })

  it("ยืนยันแล้วบอกเฉพาะ 2 ขั้นของครัว ปุ่มหลักขึ้นกับว่ามีเค้กสั่งทำไหม", async () => {
    const sku = await createSku(5)
    const custom = await detail((await seedOrder([{ quantity: 1 }])).id)
    expect(custom.steps).toEqual([
      { to: "IN_PRODUCTION", isPrimary: true, isAllowed: true, blockers: [], notices: [] },
      {
        to: "READY",
        isPrimary: false,
        isAllowed: false,
        blockers: ["มีเค้กสั่งทำ ต้องเริ่มผลิตก่อน"],
        notices: [],
      },
    ])
    const shop = await detail((await seedOrder([{ sku, quantity: 1 }])).id)
    expect(shop.steps.map(({ to, isPrimary }: Body) => [to, isPrimary])).toEqual([
      ["IN_PRODUCTION", false],
      ["READY", true],
    ])
  })
})

describe("ครัวเปลี่ยนสถานะ", () => {
  it("เริ่มแล้วทำเสร็จ ประวัติบอกว่าครัวทำ และส่งซ้ำไม่ตัดสต็อกอีก", async () => {
    const sku = await createSku(5)
    const { id } = await seedOrder([{ quantity: 1 }, { sku, quantity: 2 }])

    expect((await change(id, "IN_PRODUCTION")).status).toBe(200)
    expect(await stockOf(sku.id)).toBe(5)

    const body = { ...(await versionOf(id)), to: "READY" }
    const together = await Promise.all([post(id, body), post(id, body)])
    const later = await post(id, body)
    for (const res of [...together, later]) {
      expect(res.status).toBe(200)
      expect(res.body.data).toEqual({
        id,
        status: "READY",
        updatedAt: (await versionOf(id)).updatedAt,
      })
    }

    const { activities, movements } = await snapshot(id)
    expect(
      activities.map(({ type, fromStatus, toStatus, createdById }) => [
        type,
        fromStatus,
        toStatus,
        createdById,
      ]),
    ).toEqual([
      ["STATUS_CHANGED", "CONFIRMED", "IN_PRODUCTION", kitchen.userId],
      ["STATUS_CHANGED", "IN_PRODUCTION", "READY", kitchen.userId],
    ])
    expect(movements).toMatchObject([
      { skuId: sku.id, delta: -2, reason: "SALE", createdById: kitchen.userId },
    ])
    expect(await stockOf(sku.id)).toBe(3)
  })

  it("ไม่มีเค้กสั่งทำ กดเสร็จได้โดยไม่ต้องเริ่ม ถ้ามีได้ 409", async () => {
    const sku = await createSku(5)
    const shop = await seedOrder([{ sku, quantity: 1 }])
    const custom = await seedOrder([{ sku, quantity: 1 }, { quantity: 1 }])

    expect((await change(shop.id, "READY")).status).toBe(200)
    expect(await stockOf(sku.id)).toBe(4)

    const before = await snapshot(custom.id)
    const res = await change(custom.id, "READY")
    expect(res.status).toBe(409)
    expect(res.body).toEqual({ message: "มีเค้กสั่งทำ ต้องเริ่มผลิตก่อน" })
    expect(await snapshot(custom.id)).toEqual(before)
    expect(await stockOf(sku.id)).toBe(4)
  })

  it("สต็อกไม่พอตอบ 409 บอก SKU และจำนวนที่ขาด โดยไม่มีอะไรเปลี่ยน", async () => {
    const sku = await createSku(1, "LOW")
    const { id } = await seedOrder([{ sku, quantity: 3 }], { status: "IN_PRODUCTION" })
    const step = await stepOf(id, "READY")
    expect(step).toMatchObject({ isAllowed: false, notices: [] })
    const before = await snapshot(id)

    const res = await change(id, "READY")

    expect(res.status).toBe(409)
    expect(res.body).toEqual({ message: step.blockers.join(" ") })
    expect(res.body.message).toContain("LOW ขาด 2 ชิ้น")
    expect(await snapshot(id)).toEqual(before)
    expect(await stockOf(sku.id)).toBe(1)
  })

  it("ออเดอร์ถูกแก้หลังครัวเปิด ตอบ 409 จนกว่าจะเห็นข้อมูลใหม่", async () => {
    const { id, dueAt } = await seedOrder()
    const seen = await detail(id)
    expect(seen.editedAt).toBeNull()
    const [item] = await prisma.orderItem.findMany({ where: { orderId: id } })
    await staff.agent
      .put(`/api/v1/orders/${id}`)
      .send({
        updatedAt: seen.updatedAt,
        channel: "STORE",
        fulfillment: "PICKUP",
        dueAt: dueAt.toISOString(),
        items: [
          {
            type: "CUSTOM",
            id: item.id,
            name: "เค้ก",
            cakeMessage: "ข้อความใหม่",
            unitPrice: "1.00",
            quantity: 1,
          },
        ],
      })
      .expect(200)

    const stale = { from: "CONFIRMED", to: "IN_PRODUCTION", updatedAt: seen.updatedAt }
    const res = await post(id, stale)
    expect(res.status).toBe(409)
    expect(res.body.message).toContain("มีคนแก้ไขออเดอร์นี้ไปแล้ว")
    expect((await versionOf(id)).from).toBe("CONFIRMED")

    const latest = await detail(id)
    expect(latest.editedAt).toEqual(expect.any(String))
    expect(latest.items[0].cakeMessage).toBe("ข้อความใหม่")
    expect((await post(id, { ...stale, updatedAt: latest.updatedAt })).status).toBe(200)
  })

  it.each(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"] as const)(
    "ส่ง to เป็น %s ตอบ 400",
    async (to) => {
      const { id } = await seedOrder(undefined, { status: "IN_PRODUCTION" })
      expect((await change(id, to)).status).toBe(400)
      expect((await versionOf(id)).from).toBe("IN_PRODUCTION")
    },
  )

  it("ย้อนจากพร้อมส่ง หรือส่งช่องอื่นเพิ่ม ตอบ 400 แม้เป็นผู้จัดการ", async () => {
    const ready = await seedOrder(undefined, { status: "READY" })
    expect((await change(ready.id, "IN_PRODUCTION", manager)).status).toBe(400)

    const { id } = await seedOrder()
    const body = { ...(await versionOf(id)), to: "IN_PRODUCTION" }
    expect((await post(id, { ...body, reason: "ก" })).status).toBe(400)
    expect((await post(id, { ...body, updatedAt: undefined })).status).toBe(400)
    expect((await versionOf(id)).from).toBe("CONFIRMED")
  })
})

describe("สิทธิ์", () => {
  it("ครัวยังเรียกออเดอร์ ลูกค้า และรายการเงินไม่ได้", async () => {
    const { id } = await seedOrder()
    for (const path of ["/orders", `/orders/${id}`, "/customers", "/payments"]) {
      await kitchen.agent.get(`/api/v1${path}`).expect(403)
    }
    const body = { ...(await versionOf(id)), to: "IN_PRODUCTION" }
    await kitchen.agent.post(`/api/v1/orders/${id}/status`).send(body).expect(403)
    expect((await versionOf(id)).from).toBe("CONFIRMED")
  })

  it("พนักงานดูได้ แต่ต้องเปลี่ยนสถานะจากหน้าออเดอร์", async () => {
    const { id } = await seedOrder()
    expect((await list({}, staff)).data).toHaveLength(1)
    for (const { isAllowed, blockers, notices } of (await detail(id, staff)).steps) {
      expect({ isAllowed, notices }).toEqual({ isAllowed: false, notices: [] })
      expect(blockers[0]).toBe("เปลี่ยนสถานะได้ที่หน้าออเดอร์")
    }
    expect((await change(id, "IN_PRODUCTION", staff)).status).toBe(403)
    expect((await versionOf(id)).from).toBe("CONFIRMED")
  })

  it("ผู้จัดการเริ่มผลิตจากหน้านี้ได้", async () => {
    const { id } = await seedOrder()
    expect((await stepOf(id, "IN_PRODUCTION", manager)).isAllowed).toBe(true)
    expect((await change(id, "IN_PRODUCTION", manager)).status).toBe(200)
  })

  // ใบงานไม่อ่านยอดเงิน ถ้าเพิ่มเงื่อนไขเรื่องเงินให้แถวเหล่านี้ ปุ่มจะบอกผิดว่ากดได้
  it("ขั้นที่ครัวทำได้มี 3 แถว และไม่ขึ้นกับเงิน", () => {
    const rows = TRANSITIONS.filter(({ isKitchen }) => isKitchen)
    expect(rows.map(({ from, to }) => `${from}>${to}`)).toEqual([
      "CONFIRMED>IN_PRODUCTION",
      "CONFIRMED>READY",
      "IN_PRODUCTION>READY",
    ])
    const conditions = rows.flatMap((row) => row.conditions ?? [])
    expect(conditions).not.toContain("DEPOSIT")
    expect(conditions).not.toContain("PAID")
  })
})
