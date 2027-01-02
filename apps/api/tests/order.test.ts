import { randomUUID } from "node:crypto"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { Prisma, type OrderStatus } from "../generated/prisma/client"
import { storageBucket } from "../src/lib/image-storage"
import { moneySummary } from "../src/modules/order/order.money"
import { ORDER_VIEWS } from "../src/modules/order/order.schema"
import { createSku, login, prisma, resetShop, waitUntilBlocked } from "./helpers/db"

type Session = Awaited<ReturnType<typeof login>>
type Body = Record<string, unknown>
type Row = { id: string }

const PATH = "/api/v1/orders"
const PHONE = "0812345678"
const DAY = 24 * 60 * 60 * 1000

const storage = Object.getPrototypeOf(storageBucket("order-files")) as ReturnType<
  typeof storageBucket
>
const signedUrl = (path: string) => `https://storage.test/${path}?token=secret-token`

let staff: Session

beforeAll(async () => {
  staff = await login("STAFF")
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
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const createCustomer = (data: Partial<Prisma.CustomerUncheckedCreateInput> = {}) =>
  prisma.customer.create({ data: { name: "สมใจ", phone: PHONE, ...data } })

const skuItem = (skuId: string, overrides: Body = {}) => ({
  type: "SKU",
  skuId,
  unitPrice: "350.00",
  quantity: 1,
  ...overrides,
})
const customItem = (overrides: Body = {}) => ({
  type: "CUSTOM",
  name: "เค้กวันเกิด 2 ปอนด์",
  unitPrice: "1200.00",
  quantity: 1,
  ...overrides,
})
const orderBody = (overrides: Body = {}) => ({
  requestId: randomUUID(),
  channel: "LINE",
  fulfillment: "PICKUP",
  dueAt: new Date(Date.now() + 2 * DAY).toISOString(),
  items: [customItem()],
  ...overrides,
})
const deliveryBody = (customerId: string | null, overrides: Body = {}) =>
  orderBody({
    customerId,
    fulfillment: "DELIVERY",
    recipientName: "มานี",
    recipientPhone: "089-876 5432",
    address: "1 ถนนสุขุมวิท",
    postalCode: "10110",
    ...overrides,
  })

const post = (body: Body) => staff.agent.post(PATH).send(body)
const create = async (body: Body = orderBody()) => (await post(body).expect(201)).body.data
const detail = async (id: string) => (await staff.agent.get(`${PATH}/${id}`).expect(200)).body.data
const list = async (query: Body = {}) =>
  (await staff.agent.get(PATH).query(query).expect(200)).body as {
    data: (Row & Body)[]
    meta: Body
  }
const idsOf = async (query: Body = {}) => (await list(query)).data.map(({ id }) => id)
const counts = async () => (await staff.agent.get(`${PATH}/counts`).expect(200)).body.data

const orderData = (data: Partial<Prisma.OrderCreateManyInput> = {}) => ({
  requestId: randomUUID(),
  channel: "STORE" as const,
  fulfillment: "PICKUP" as const,
  dueAt: new Date("2027-01-15T09:00:00Z"),
  itemsTotal: data.total ?? "100.00",
  total: "100.00",
  createdById: staff.userId,
  ...data,
})

/** ออเดอร์ที่ใส่ลงฐานข้อมูลตรง ๆ เพื่อตั้งสถานะและยอดเงินได้ทุกแบบ */
const seedOrder = (data: Partial<Prisma.OrderUncheckedCreateInput> = {}) =>
  prisma.order.create({ data: orderData(data) })

const referencePath = () => `references/${randomUUID()}.webp`

describe("POST /orders", () => {
  it("สร้างออเดอร์ที่มีทั้งสินค้าและเค้กสั่งทำ คิดยอดจากฐานข้อมูล และคัดลอกชื่อเบอร์จากลูกค้า", async () => {
    const customer = await createCustomer({ allergies: "ถั่ว" })
    const sku = await createSku(0)
    const image = referencePath()

    const res = await post(
      deliveryBody(customer.id, {
        dueAt: "2099-01-20T16:00:00+07:00",
        items: [
          skuItem(sku.id, { quantity: 3, unitPrice: "350" }),
          customItem({
            details: "ครีมสด\nสีชมพู",
            cakeMessage: "สุขสันต์วันเกิด",
            imagePaths: [image],
          }),
        ],
        discount: "100.50",
        discountReason: "ลูกค้าประจำ",
        deliveryFee: "60",
        allergyNote: "ไม่ใส่นม",
        instructions: "โทรก่อนส่ง",
      }),
    )

    expect(res.status).toBe(201)
    expect(res.body.data).toEqual({ id: expect.any(String), number: 1001 })
    expect(await detail(res.body.data.id)).toEqual({
      id: res.body.data.id,
      number: 1001,
      status: "PENDING",
      channel: "LINE",
      customer: { id: customer.id, allergies: "ถั่ว", isDeleted: false },
      customerName: "สมใจ",
      customerPhone: PHONE,
      fulfillment: "DELIVERY",
      dueAt: "2099-01-20T09:00:00.000Z",
      recipientName: "มานี",
      recipientPhone: "0898765432",
      address: "1 ถนนสุขุมวิท",
      postalCode: "10110",
      allergyNote: "ไม่ใส่นม",
      instructions: "โทรก่อนส่ง",
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
      money: {
        itemsTotal: "2250.00",
        discount: "100.50",
        discountReason: "ลูกค้าประจำ",
        deliveryFee: "60.00",
        total: "2209.50",
        paymentStatus: "UNPAID",
        netReceived: "0.00",
        depositRequired: "1104.75",
        outstanding: "2209.50",
        amountToReturn: "0.00",
        pendingAmount: "0.00",
        receivable: "2209.50",
        depositShortfall: "1104.75",
        depositMissing: "0.00",
        actions: ["RECEIVE"],
      },
      editing: { isAllowed: true, blocker: null },
      rescheduling: { isAllowed: true, blocker: null },
      personalData: null,
      statusSteps: [
        {
          to: "CONFIRMED",
          kind: "FORWARD",
          isPrimary: true,
          isAllowed: false,
          blockers: ["มัดจำยังขาด ฿1104.75 ถ้าจะทำต่อต้องให้ผู้จัดการหรือแอดมินทำพร้อมเหตุผล"],
          notices: [],
          needs: [],
          amountToReturn: null,
        },
        {
          to: "CANCELLED",
          kind: "CANCEL",
          isPrimary: false,
          isAllowed: true,
          blockers: [],
          notices: [],
          needs: ["REASON"],
          amountToReturn: "0.00",
        },
      ],
      payments: [],
      items: [
        {
          id: expect.any(String),
          type: "SKU",
          skuId: sku.id,
          setId: null,
          components: [],
          name: "CHOC-1",
          variantLabel: null,
          skuCode: "CHOC-1",
          details: null,
          cakeMessage: null,
          unitPrice: "350.00",
          quantity: 3,
          sale: { available: 0, maxQuantity: null, canChange: false },
          lineTotal: "1050.00",
          images: [],
        },
        {
          id: expect.any(String),
          type: "CUSTOM",
          skuId: null,
          setId: null,
          components: [],
          name: "เค้กวันเกิด 2 ปอนด์",
          variantLabel: null,
          skuCode: null,
          details: "ครีมสด\nสีชมพู",
          cakeMessage: "สุขสันต์วันเกิด",
          unitPrice: "1200.00",
          quantity: 1,
          sale: null,
          lineTotal: "1200.00",
          images: [
            {
              path: image,
              url: signedUrl(image),
              smallUrl: signedUrl(image.replace(".webp", "-sm.webp")),
            },
          ],
        },
      ],
      activities: [
        {
          id: expect.any(String),
          type: "CREATED",
          fromStatus: null,
          toStatus: null,
          note: null,
          createdAt: expect.any(String),
          createdBy: { id: staff.userId, name: "ผู้ทดสอบ" },
          payment: null,
        },
      ],
    })
  })

  it("คัดลอกตัวเลือกตามลำดับของสินค้า และแก้สินค้าหรือลูกค้าทีหลังออเดอร์เก่าไม่เปลี่ยน", async () => {
    const customer = await createCustomer()
    const sku = await createSku(5)
    for (const [sortOrder, name] of ["ขนาด", "รส"].entries()) {
      const attribute = await prisma.variantAttribute.create({
        data: { name, options: { create: { name: `${name}หนึ่ง` } } },
        include: { options: true },
      })
      await prisma.productAttribute.create({
        data: { productId: sku.productId, attributeId: attribute.id, sortOrder },
      })
      await prisma.productSkuValue.create({
        data: { skuId: sku.id, optionId: attribute.options[0].id },
      })
    }
    const { id } = await create(orderBody({ customerId: customer.id, items: [skuItem(sku.id)] }))
    const before = await detail(id)
    expect(before.items[0].variantLabel).toBe("ขนาดหนึ่ง / รสหนึ่ง")

    await prisma.productSku.update({
      where: { id: sku.id },
      data: { price: "999.00", sku: "NEW-1" },
    })
    await prisma.product.update({ where: { id: sku.productId }, data: { name: "ชื่อใหม่" } })
    await prisma.variantOption.updateMany({ data: { name: "ค่าใหม่" } })
    await prisma.customer.update({
      where: { id: customer.id },
      data: { name: "ชื่อใหม่", phone: "0800000000" },
    })

    expect(await detail(id)).toEqual(before)
  })

  it("ลูกค้าหน้าร้านไม่ต้องมีชื่อ หรือกรอกชื่อและเบอร์เองได้", async () => {
    const anonymous = await create(orderBody({ customerName: "", customerPhone: "" }))
    expect(await detail(anonymous.id)).toMatchObject({
      customer: null,
      customerName: null,
      customerPhone: null,
      recipientName: null,
    })

    const named = await create(orderBody({ customerName: "ปิติ", customerPhone: "081-234-5678" }))
    expect(await detail(named.id)).toMatchObject({
      customer: null,
      customerName: "ปิติ",
      customerPhone: PHONE,
    })
  })

  const invalid: [string, () => Body, string][] = [
    ["ลูกค้าหน้าร้านเลือกจัดส่ง", () => deliveryBody(null), "customerId"],
    ["จัดส่งแต่ไม่มีชื่อผู้รับ", () => deliveryBody(randomUUID(), { recipientName: " " }), "recipientName"],
    [
      "จัดส่งแต่ไม่มีเบอร์ผู้รับ",
      () => deliveryBody(randomUUID(), { recipientPhone: undefined }),
      "recipientPhone",
    ],
    ["จัดส่งแต่ไม่มีที่อยู่", () => deliveryBody(randomUUID(), { address: "" }), "address"],
    [
      "ส่งชื่อมาทับชื่อลูกค้า",
      () => orderBody({ customerId: randomUUID(), customerName: "คนอื่น" }),
      "customerName",
    ],
    ["ไม่มีรายการ", () => orderBody({ items: [] }), "items"],
    ["จำนวนเป็น 0", () => orderBody({ items: [customItem({ quantity: 0 })] }), "items.0.quantity"],
    [
      "จำนวนเกิน Int",
      () => orderBody({ items: [customItem({ quantity: 3_000_000_000 })] }),
      "items.0.quantity",
    ],
    [
      "ราคาติดลบ",
      () => orderBody({ items: [customItem({ unitPrice: "-1" })] }),
      "items.0.unitPrice",
    ],
    [
      "ราคาเป็นตัวเลข",
      () => orderBody({ items: [customItem({ unitPrice: 1200 })] }),
      "items.0.unitPrice",
    ],
    ["ส่วนลดไม่มีเหตุผล", () => orderBody({ discount: "10" }), "discountReason"],
    [
      "ส่วนลดเกินผลรวมรายการ",
      () => orderBody({ discount: "1200.01", discountReason: "แถม" }),
      "discount",
    ],
    [
      "ยอดรวมเกินที่เก็บได้",
      () => orderBody({ items: [customItem({ unitPrice: "9999999999.99", quantity: 2 })] }),
      "items",
    ],
    [
      "รูปจากโฟลเดอร์สลิป",
      () => orderBody({ items: [customItem({ imagePaths: [`slips/${randomUUID()}.webp`] })] }),
      "items.0.imagePaths.0",
    ],
    ["วันรับอยู่ไกลเกินไป", () => orderBody({ dueAt: "9999-01-01T00:00:00Z" }), "dueAt"],
    ["วันรับไม่บอกเขตเวลา", () => orderBody({ dueAt: "2099-01-01T00:00:00" }), "dueAt"],
  ]
  it.each(invalid)("%s ตอบ 400", async (_label, body, field) => {
    const res = await post(body())
    expect(res.body.errors).toEqual([expect.objectContaining({ field })])
    expect(res.status).toBe(400)
    expect(await prisma.order.count()).toBe(0)
  })

  it("ค่าส่งทำให้ยอดรวมเกินที่เก็บได้ตอบ 400", async () => {
    const { id } = await createCustomer()
    const res = await post(
      deliveryBody(id, {
        items: [customItem({ unitPrice: "9999999999.99" })],
        deliveryFee: "0.01",
      }),
    )
    expect(res.status).toBe(400)
    expect(await prisma.order.count()).toBe(0)
  })

  it("ใช้รูปเดียวกันสองรายการตอบ 400", async () => {
    const imagePaths = [referencePath()]
    const res = await post(
      orderBody({ items: [customItem({ imagePaths }), customItem({ imagePaths })] }),
    )
    expect(res.status).toBe(400)
  })

  it.each([
    ["ยอดรวมที่หน้าเว็บคิดเอง", { total: "1.00" }],
    ["ค่าส่งของออเดอร์ที่รับเอง", { deliveryFee: "60" }],
  ])("ไม่รับ%s", async (_label, extra) => {
    expect((await post(orderBody(extra))).status).toBe(400)
  })

  it("วันรับเป็นวันนี้ที่เลยเวลาแล้วได้ แต่ก่อนวันนี้ตามเวลาไทยไม่ได้", async () => {
    // 23:59 ของไทย ยังเป็นวันเดียวกันใน UTC ส่วน 00:00 ของไทยเป็นวันก่อนหน้าใน UTC
    const midnight =
      Math.floor((Date.now() + 7 * 60 * 60 * 1000) / DAY) * DAY + DAY - 7 * 60 * 60 * 1000
    for (const now of [midnight, midnight + DAY - 1]) {
      vi.useFakeTimers({ toFake: ["Date"], now })
      await create(orderBody({ dueAt: new Date(midnight).toISOString() }))
      const res = await post(orderBody({ dueAt: new Date(midnight - 1).toISOString() }))
      expect(res.status).toBe(400)
      expect(res.body.errors).toEqual([expect.objectContaining({ field: "dueAt" })])
    }
  })

  it("บอกทุกรายการที่ราคาเปลี่ยนหรือขายไม่ได้ และไม่สร้างออเดอร์", async () => {
    const changed = await createSku(1, "CHANGED")
    const inactive = await createSku(1, "INACTIVE")
    const inactiveProduct = await createSku(1, "INACTIVE-PRODUCT")
    const deleted = await createSku(1, "DELETED")
    const deletedProduct = await createSku(1, "DELETED-PRODUCT")
    const good = await createSku(1, "GOOD")
    const unknown = randomUUID()
    const deletedAt = new Date()
    await prisma.productSku.update({ where: { id: changed.id }, data: { price: "360.50" } })
    await prisma.productSku.update({ where: { id: inactive.id }, data: { status: "INACTIVE" } })
    await prisma.productSku.update({ where: { id: deleted.id }, data: { deletedAt } })
    await prisma.product.update({
      where: { id: inactiveProduct.productId },
      data: { status: "INACTIVE" },
    })
    await prisma.product.update({ where: { id: deletedProduct.productId }, data: { deletedAt } })

    const ids = [good, changed, inactive, inactiveProduct, deleted, deletedProduct].map((s) => s.id)
    const res = await post(
      orderBody({ items: [customItem(), ...ids.map((id) => skuItem(id)), skuItem(unknown)] }),
    )

    expect(res.status).toBe(409)
    expect(res.body).toEqual({
      message: "ราคาหรือสถานะของสินค้าเปลี่ยนไปแล้ว กรุณาตรวจสอบรายการ",
      data: {
        items: [
          { index: 2, skuId: changed.id, reason: "PRICE_CHANGED", currentPrice: "360.50" },
          { index: 3, skuId: inactive.id, reason: "INACTIVE", currentPrice: "350.00" },
          { index: 4, skuId: inactiveProduct.id, reason: "INACTIVE", currentPrice: "350.00" },
          { index: 5, skuId: deleted.id, reason: "DELETED", currentPrice: null },
          { index: 6, skuId: deletedProduct.id, reason: "DELETED", currentPrice: null },
          { index: 7, skuId: unknown, reason: "NOT_FOUND", currentPrice: null },
        ],
      },
    })
    expect(await prisma.order.count()).toBe(0)
  })

  it("รูปที่ออเดอร์อื่นใช้แล้วตอบ 409 และไม่เหลือออเดอร์ค้าง", async () => {
    const items = [customItem({ imagePaths: [referencePath()] })]
    await create(orderBody({ items }))

    const res = await post(orderBody({ items }))

    expect(res.status).toBe(409)
    expect(await prisma.order.count()).toBe(1)
  })
})

describe("ส่ง requestId เดิมซ้ำ", () => {
  it("ได้ออเดอร์เดิมด้วย 200 แม้ราคา สินค้า ลูกค้า และวันรับใช้ไม่ได้แล้ว", async () => {
    const customer = await createCustomer()
    const sku = await createSku(1)
    const body = orderBody({
      customerId: customer.id,
      dueAt: new Date().toISOString(),
      items: [skuItem(sku.id)],
    })
    const first = await create(body)

    await prisma.productSku.update({ where: { id: sku.id }, data: { price: "1", stock: 0 } })
    await prisma.product.update({ where: { id: sku.productId }, data: { deletedAt: new Date() } })
    await prisma.customer.update({ where: { id: customer.id }, data: { deletedAt: new Date() } })
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 2 * DAY })

    const again = await post(body)
    expect(again.status).toBe(200)
    expect(again.body.data).toEqual(first)
    expect(await prisma.order.count()).toBe(1)
    expect(await prisma.orderActivity.count()).toBe(1)
  })

  it("ส่งพร้อมกันได้ออเดอร์เดียว", async () => {
    const customer = await createCustomer()
    const body = orderBody({ customerId: customer.id })

    // ให้ทั้งสองคำขอผ่านการหา requestId เดิมไปแล้ว ก่อนปล่อยให้บันทึก
    let sent: Promise<Awaited<ReturnType<typeof post>>>[] = []
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM customer WHERE id = ${customer.id}::uuid FOR UPDATE`
      sent = [1, 2].map(() => Promise.resolve(post(body)))
      await waitUntilBlocked(2)
    })
    const results = await Promise.all(sent)

    expect(results.map(({ status }) => status).sort()).toEqual([200, 201])
    expect(results[0].body).toEqual(results[1].body)
    expect(await prisma.order.count()).toBe(1)
    expect(await prisma.orderItem.count()).toBe(1)
  })
})

describe("สร้างออเดอร์สวนกับการแก้หรือลบลูกค้า", () => {
  const createDuring = async (data: Prisma.CustomerUpdateInput) => {
    const customer = await createCustomer()
    let sent: Promise<Awaited<ReturnType<typeof post>>> | undefined
    await prisma.$transaction(async (tx) => {
      await tx.customer.update({ where: { id: customer.id }, data })
      sent = Promise.resolve(post(orderBody({ customerId: customer.id })))
      await waitUntilBlocked()
    })
    return sent!
  }

  it("ใช้ชื่อและเบอร์ล่าสุด", async () => {
    const res = await createDuring({ name: "ชื่อใหม่", phone: "0800000000" })
    expect(res.status).toBe(201)
    expect(await detail(res.body.data.id)).toMatchObject({
      customerName: "ชื่อใหม่",
      customerPhone: "0800000000",
    })
  })

  it("ลูกค้าที่เพิ่งถูกลบตอบ 404 และไม่เหลือออเดอร์", async () => {
    const res = await createDuring({ deletedAt: new Date() })
    expect(res.status).toBe(404)
    expect(await prisma.order.count()).toBe(0)
  })
})

describe("GET /orders", () => {
  it("ส่งเฉพาะข้อมูลที่ตารางใช้ เรียงตามวันรับแล้วเลขออเดอร์", async () => {
    const sku = await createSku(1)
    const later = await seedOrder({ dueAt: new Date("2099-02-01T00:00:00Z") })
    const first = await create(
      orderBody({
        customerName: "ปิติ",
        customerPhone: PHONE,
        dueAt: "2099-01-01T03:00:00Z",
        items: [skuItem(sku.id, { quantity: 2 }), customItem()],
      }),
    )
    const second = await seedOrder({ dueAt: new Date("2099-01-01T03:00:00Z") })

    const { data, meta } = await list()

    expect(meta).toEqual({ page: 1, limit: 20, total: 3, totalPages: 1 })
    expect(data.map(({ id }) => id)).toEqual([first.id, second.id, later.id])
    expect(data[0]).toEqual({
      id: first.id,
      number: first.number,
      status: "PENDING",
      customerName: "ปิติ",
      fulfillment: "PICKUP",
      dueAt: "2099-01-01T03:00:00.000Z",
      createdAt: expect.any(String),
      total: "1900.00",
      paymentStatus: "UNPAID",
      amountToReturn: "0.00",
      firstItem: { name: "CHOC-1", variantLabel: null, quantity: 2 },
      itemCount: 2,
    })
    expect(data[1]).toMatchObject({ firstItem: null, itemCount: 0 })

    const page = await list({ page: 2, limit: 1 })
    expect(page.data.map(({ id }) => id)).toEqual([second.id])
    expect(page.meta).toEqual({ page: 2, limit: 1, total: 3, totalPages: 3 })
  })

  it.each([
    ["เลขออเดอร์", "1002"],
    ["เลขออเดอร์ที่มี #", "#1002"],
    ["ชื่อ ไม่สนตัวพิมพ์", "SOM_J"],
    ["เบอร์ที่มีขีด", "081-234"],
  ])("ค้นด้วย%s", async (_label, search) => {
    await seedOrder({ customerName: "somXjai", customerPhone: "0899999999" })
    const { id } = await seedOrder({ customerName: "som_jai", customerPhone: PHONE })
    expect(await idsOf({ search })).toEqual([id])
  })

  it.each(["-", "#", "%", "99999999999999999999", "' OR 1=1 --"])(
    "คำค้น %s ไม่ตรงกับออเดอร์ไหน",
    async (search) => {
      await seedOrder({ customerName: "สมใจ", customerPhone: PHONE })
      expect(await idsOf({ search })).toEqual([])
    },
  )

  it("เรียงวันรับใหม่สุดก่อนได้ ทั้งในหน้าเดียวกันและข้ามหน้า", async () => {
    const ids: string[] = []
    for (const day of ["10", "12", "11", "12"]) {
      ids.push((await seedOrder({ dueAt: new Date(`2027-01-${day}T09:00:00Z`) })).id)
    }
    const [a, b, c, d] = ids

    expect(await idsOf()).toEqual([a, c, b, d])
    expect(await idsOf({ sortBy: "dueAt", sortDir: "desc", limit: 3 })).toEqual([d, b, c])
    expect(await idsOf({ sortBy: "dueAt", sortDir: "desc", limit: 3, page: 2 })).toEqual([a])
  })

  it("กรองด้วยสถานะ วิธีรับ และลูกค้า พร้อมกันได้", async () => {
    const customer = await createCustomer()
    const target = await seedOrder({ customerId: customer.id, status: "READY" })
    await seedOrder({ customerId: customer.id })
    await seedOrder({ status: "READY" })
    const delivery = await seedOrder({
      fulfillment: "DELIVERY",
      recipientName: "มานี",
      recipientPhone: PHONE,
      address: "1 ถนนสุขุมวิท",
    })

    expect(await idsOf({ customerId: customer.id, status: "READY" })).toEqual([target.id])
    expect(await idsOf({ fulfillment: "DELIVERY" })).toEqual([delivery.id])
    expect(await idsOf({ view: "pending", fulfillment: "DELIVERY" })).toEqual([delivery.id])
  })

  it("ช่วงวันรับนับทั้งวันตามเวลาไทย", async () => {
    const at = (time: string) => seedOrder({ dueAt: new Date(time) })
    await at("2027-03-09T23:59:59.999+07:00")
    const first = await at("2027-03-10T00:00:00.000+07:00")
    const last = await at("2027-03-11T23:59:59.999+07:00")
    await at("2027-03-12T00:00:00.000+07:00")

    expect(await idsOf({ startDate: "2027-03-10", endDate: "2027-03-11" })).toEqual([
      first.id,
      last.id,
    ])
  })

  it.each([
    { status: "DONE" },
    { view: "late" },
    { paymentStatus: "CONFIRMED" },
    { startDate: "2027-03-10" },
    { startDate: "2027-03-11", endDate: "2027-03-10" },
  ])("ตัวกรอง %o ตอบ 400", async (query) => {
    await staff.agent.get(PATH).query(query).expect(400)
  })

  /** คืนเงินก่อน พร้อม และหลังออเดอร์สำเร็จ รวมถึงรายการคืนที่ถูกยกเลิก คู่กับยอดที่ควรนับว่าคืนหลังสำเร็จ */
  const seedCompletedRefunds = async () => {
    const completedAt = new Date("2027-01-10T05:00:00.000Z")
    const at = (ms: number) => new Date(completedAt.getTime() + ms)
    const cases = [
      { received: "100", refunds: [[1, "20"]], late: "20" },
      { received: "100", refunds: [[0, "20"]], late: "20" },
      { received: "100", refunds: [[-1, "20"]], late: "0" },
      { received: "100", refunds: [[1, "100"]], late: "100" },
      { received: "60", refunds: [[1, "60"]], late: "60" },
      { received: "60", refunds: [[1, "20.01"]], late: "20.01" },
      { received: "120", refunds: [[1, "20"]], late: "20" },
      { received: "120", refunds: [[1, "10"]], late: "10" },
      {
        received: "100",
        refunds: [
          [-1, "10"],
          [1, "20"],
          [2, "5"],
        ],
        late: "25",
      },
      { received: "100", refunds: [[-1, "10"]], voided: [1, "20"], late: "0" },
    ] as {
      received: string
      refunds: [number, string][]
      voided?: [number, string]
      late: string
    }[]

    return Promise.all(
      cases.map(async ({ received, refunds, voided, late }) => {
        const toPayment = ([ms, amount]: [number, string], status: "CONFIRMED" | "VOIDED") => ({
          requestId: randomUUID(),
          kind: "REFUND" as const,
          method: "CASH" as const,
          status,
          amount,
          reason: "ทดสอบ",
          createdById: staff.userId,
          createdAt: at(ms),
        })
        const order = await prisma.order.create({
          data: {
            ...orderData({
              total: "100",
              itemsTotal: "100",
              status: "COMPLETED",
              receivedAmount: received,
              refundedAmount: refunds.reduce((sum, [, amount]) => sum + Number(amount), 0),
            }),
            payments: {
              create: [
                ...refunds.map((row) => toPayment(row, "CONFIRMED")),
                ...(voided ? [toPayment(voided, "VOIDED")] : []),
              ],
            },
            activities: {
              create: {
                type: "STATUS_CHANGED",
                fromStatus: "READY",
                toStatus: "COMPLETED",
                createdById: staff.userId,
                createdAt: completedAt,
              },
            },
          },
        })
        return { ...order, refundedAfterCompletion: new Prisma.Decimal(late) }
      }),
    )
  }

  it("ตัวกรองสถานะเงิน มุมมองค้างชำระ และมุมมองต้องคืนเงินตรงกับสูตรใน order.money ทุกแบบ", async () => {
    const data: Prisma.OrderCreateManyInput[] = []
    for (const total of ["0", "100", "100.01"]) {
      for (const received of ["0", "0.01", "100", "100.01", "150"]) {
        for (const refunded of new Set(["0", "0.01", "50", received])) {
          if (Number(refunded) > Number(received)) continue
          for (const status of ["CONFIRMED", "CANCELLED"] as const) {
            data.push(
              orderData({
                total,
                itemsTotal: total,
                receivedAmount: received,
                refundedAmount: refunded,
                status,
              }),
            )
          }
        }
      }
    }
    // ใส่ทีละรายการช้าจนเกินเวลาบน CI แล้วออเดอร์ที่ยังใส่ไม่หมดไปปนกับเทสต์ถัดไป
    const saved = await prisma.order.createManyAndReturn({ data })
    const completed = await seedCompletedRefunds()
    const orders = [
      ...saved.map((order) => ({ ...order, refundedAfterCompletion: new Prisma.Decimal(0) })),
      ...completed,
    ].sort((a, b) => a.number - b.number)
    const expected = (match: (money: ReturnType<typeof moneySummary>) => boolean) =>
      orders.filter((order) => match(moneySummary(order))).map(({ id }) => id)

    for (const paymentStatus of ["UNPAID", "PARTIAL", "PAID", "REFUNDED"]) {
      const ids = expected((money) => money.paymentStatus === paymentStatus)
      expect(ids.length).toBeGreaterThan(0)
      expect(await idsOf({ paymentStatus, limit: 100 })).toEqual(ids)
    }
    const sumOf = (field: "outstanding" | "amountToReturn") =>
      orders
        .reduce((sum, order) => sum.plus(moneySummary(order)[field]), new Prisma.Decimal(0))
        .toFixed(2)
    const owed = expected((money) => money.outstanding.gt(0))
    expect(await idsOf({ view: "outstanding", limit: 100 })).toEqual(owed)
    expect(await counts()).toMatchObject({
      outstanding: owed.length,
      outstandingAmount: sumOf("outstanding"),
    })

    const toReturn = expected((money) => money.amountToReturn.gt(0))
    expect(toReturn.length).toBeGreaterThan(0)
    expect(await idsOf({ view: "toReturn", limit: 100 })).toEqual(toReturn)
    expect(await counts()).toMatchObject({
      toReturn: toReturn.length,
      toReturnAmount: sumOf("amountToReturn"),
    })
  })

  it("รายการบอกยอดที่ต้องคืน", async () => {
    const paid = { total: "100", itemsTotal: "100" }
    await seedOrder({ ...paid, status: "CANCELLED", receivedAmount: "50", refundedAmount: "20" })
    await seedOrder({ ...paid, status: "COMPLETED", receivedAmount: "130.50" })
    await seedOrder({ ...paid, status: "COMPLETED", receivedAmount: "100" })
    await seedOrder({ ...paid, status: "CANCELLED", receivedAmount: "50", refundedAmount: "50" })

    const { data } = await list()
    expect(data.map(({ amountToReturn }) => amountToReturn)).toEqual([
      "30.00",
      "30.50",
      "0.00",
      "0.00",
    ])
  })
})

describe("GET /orders/counts", () => {
  it("ไม่มีออเดอร์ได้ 0 ทุกมุมมอง", async () => {
    expect(await counts()).toEqual({
      all: 0,
      pending: 0,
      dueToday: 0,
      outstanding: 0,
      toReturn: 0,
      inProduction: 0,
      completed: 0,
      confirmed: 0,
      ready: 0,
      overdue: 0,
      outstandingAmount: "0.00",
      toReturnAmount: "0.00",
    })
  })

  it("ยอดค้างไม่รวมออเดอร์ที่ยกเลิก และยอดต้องคืนหักส่วนที่คืนไปแล้ว", async () => {
    await seedOrder({ total: "100.50", receivedAmount: "40", refundedAmount: "10.25" })
    await seedOrder({ total: "1000", status: "COMPLETED", receivedAmount: "999.99" })
    await seedOrder({ total: "500", status: "CANCELLED" })
    await seedOrder({
      total: "500",
      status: "CANCELLED",
      receivedAmount: "50",
      refundedAmount: "20",
    })
    await seedOrder({ total: "100", status: "READY", receivedAmount: "130.50" })
    await seedOrder({
      total: "80",
      status: "CANCELLED",
      receivedAmount: "80",
      refundedAmount: "80",
    })

    expect(await counts()).toMatchObject({
      outstanding: 2,
      outstandingAmount: "70.76",
      toReturn: 2,
      toReturnAmount: "60.50",
    })
  })

  it("จำนวนของแต่ละขั้นตอนตรงกับรายการที่กรองสถานะนั้น", async () => {
    const amounts = {
      PENDING: 1,
      CONFIRMED: 2,
      IN_PRODUCTION: 3,
      READY: 4,
      COMPLETED: 1,
      CANCELLED: 1,
    }
    for (const [status, amount] of Object.entries(amounts)) {
      for (let n = 0; n < amount; n++) await seedOrder({ status: status as OrderStatus })
    }

    const { pending, confirmed, inProduction, ready } = await counts()
    expect({ pending, confirmed, inProduction, ready }).toEqual({
      pending: 1,
      confirmed: 2,
      inProduction: 3,
      ready: 4,
    })
    expect((await list({ status: "CONFIRMED" })).meta.total).toBe(confirmed)
    expect((await list({ status: "READY" })).meta.total).toBe(ready)
  })

  it("เลยเวลานัดนับหลังเวลานั้นพอดี เฉพาะที่ยังไม่จบ และตรงกับตารางนัดของวันนี้", async () => {
    const midnight =
      Math.floor((Date.now() + 7 * 60 * 60 * 1000) / DAY) * DAY + DAY - 7 * 60 * 60 * 1000
    const at = (time: number, status: OrderStatus = "READY") =>
      seedOrder({ dueAt: new Date(time), status })
    await at(midnight - 1)
    await at(midnight - 1, "CANCELLED")
    await at(midnight, "COMPLETED")
    await at(midnight, "PENDING")
    await at(midnight + 1)

    for (const [now, expected] of [
      [midnight - 1, 0],
      [midnight, 1],
      [midnight + 1, 2],
      [midnight + 2, 3],
    ]) {
      vi.useFakeTimers({ toFake: ["Date"], now })
      const { overdue } = await counts()
      expect(overdue).toBe(expected)

      const day = new Date(now + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)
      const schedule = (await staff.agent.get(`${PATH}/schedule`).query({ day }).expect(200)).body
      const late = schedule.data.orders.filter(
        ({ dueAt, status }: { dueAt: string; status: string }) =>
          Date.parse(dueAt) < now && status !== "COMPLETED",
      )
      expect(schedule.meta.overdueTotal + late.length).toBe(overdue)
    }
  })

  it("ต้องส่งวันนี้ใช้วันของไทย และทุกมุมมองนับตรงกับรายการ ทั้งตอน 00:00 และ 23:59", async () => {
    const midnight =
      Math.floor((Date.now() + 7 * 60 * 60 * 1000) / DAY) * DAY + DAY - 7 * 60 * 60 * 1000
    const at = (time: number, data: Partial<Prisma.OrderUncheckedCreateInput> = {}) =>
      seedOrder({ dueAt: new Date(time), ...data })
    await at(midnight - 1)
    const first = await at(midnight, { status: "IN_PRODUCTION" })
    const last = await at(midnight + DAY - 1, { status: "READY", receivedAmount: "100" })
    await at(midnight + DAY)
    await at(midnight, { status: "COMPLETED", receivedAmount: "40" })
    await at(midnight, { status: "CANCELLED" })

    for (const now of [midnight, midnight + DAY - 1]) {
      vi.useFakeTimers({ toFake: ["Date"], now })
      const result = await counts()
      expect(result).toEqual({
        all: 6,
        pending: 2,
        dueToday: 2,
        outstanding: 4,
        toReturn: 0,
        inProduction: 1,
        completed: 1,
        confirmed: 0,
        ready: 1,
        overdue: now === midnight ? 1 : 2,
        outstandingAmount: "360.00",
        toReturnAmount: "0.00",
      })
      expect(await idsOf({ view: "dueToday" })).toEqual([first.id, last.id])
      for (const view of ORDER_VIEWS) {
        expect((await list({ view })).meta.total).toBe(result[view])
      }
    }
  })
})

describe("GET /orders/:id", () => {
  it("ไม่พบออเดอร์ตอบ 404", async () => {
    await staff.agent.get(`${PATH}/${randomUUID()}`).expect(404)
  })

  it("แสดงการแพ้ล่าสุดของลูกค้า ไม่ใช่ตอนสั่ง", async () => {
    const customer = await createCustomer()
    const { id } = await create(orderBody({ customerId: customer.id }))
    await prisma.customer.update({ where: { id: customer.id }, data: { allergies: "กลูเตน" } })
    expect((await detail(id)).customer.allergies).toBe("กลูเตน")
  })

  it("ประวัติเรียงใหม่สุดก่อน และบัญชีที่ไม่มีแล้วเป็น null", async () => {
    const { id } = await seedOrder()
    const activity = (createdById: string, createdAt: string, note: string) =>
      prisma.orderActivity.create({
        data: { orderId: id, type: "NOTE", createdById, createdAt: new Date(createdAt), note },
      })
    await activity(randomUUID(), "2026-12-01", "เก่า")
    await activity(staff.userId, "2026-12-02", "ใหม่")

    expect((await detail(id)).activities).toEqual([
      expect.objectContaining({ note: "ใหม่", createdBy: { id: staff.userId, name: "ผู้ทดสอบ" } }),
      expect.objectContaining({ note: "เก่า", createdBy: null }),
    ])
  })

  it("สร้างลิงก์รูปไม่ได้ ออเดอร์ยังเปิดได้ และ log ไม่มีลิงก์", async () => {
    const path = referencePath()
    const { id } = await create(orderBody({ items: [customItem({ imagePaths: [path] })] }))
    vi.spyOn(storage, "createSignedUrls").mockRejectedValue(new Error("storage ล่ม"))
    const log = vi.spyOn(console, "error").mockImplementation(() => {})

    expect((await detail(id)).items[0].images).toEqual([{ path, url: null, smallUrl: null }])
    expect(log).toHaveBeenCalledOnce()
    expect(JSON.stringify(log.mock.calls)).not.toContain("http")
  })
})

describe("POST /orders/:id/notes", () => {
  const addNote = (id: string, body: Body = {}) =>
    staff.agent
      .post(`${PATH}/${id}/notes`)
      .send({ requestId: randomUUID(), note: "ลูกค้าโทรมา", customerId: null, ...body })
  const notesOf = async (id: string) =>
    (await detail(id)).activities.map(({ note }: { note: string | null }) => note)

  it("ตัดช่องว่างหัวท้าย คงการขึ้นบรรทัด และคืนรูปแบบเดียวกับประวัติ", async () => {
    const { id } = await create()
    const before = await prisma.order.findUniqueOrThrow({ where: { id } })

    const res = await addNote(id, { note: "  ลูกค้าโทรมา\nขอเลื่อนเวลา " }).expect(201)

    expect(res.body.data).toEqual({
      id: expect.any(String),
      type: "NOTE",
      fromStatus: null,
      toStatus: null,
      note: "ลูกค้าโทรมา\nขอเลื่อนเวลา",
      createdAt: expect.any(String),
      createdBy: { id: staff.userId, name: "ผู้ทดสอบ" },
      payment: null,
    })
    expect((await detail(id)).activities[0]).toEqual(res.body.data)
    // บันทึกภายในไม่ใช่การแก้ออเดอร์ คนที่กำลังแก้อยู่ต้องไม่ถูกบอกว่าข้อมูลเก่า
    expect((await prisma.order.findUniqueOrThrow({ where: { id } })).updatedAt).toEqual(
      before.updatedAt,
    )
  })

  it.each([
    { requestId: undefined },
    { requestId: "ไม่ใช่ uuid" },
    { note: undefined },
    { note: " \n " },
    { note: "ก".repeat(1001) },
    { type: "EDITED" },
    { customerId: undefined },
    { customerId: "ไม่ใช่ uuid" },
  ])("คำขอใช้ไม่ได้ตอบ 400 (%#)", async (body) => {
    const { id } = await seedOrder()
    await addNote(id, body).expect(400)
    expect(await prisma.orderActivity.count()).toBe(0)
  })

  it("ไม่พบออเดอร์ตอบ 404", async () => {
    const res = await addNote(randomUUID()).expect(404)
    expect(res.body.message).toBe("ไม่พบออเดอร์นี้")
  })

  it.each(["COMPLETED", "CANCELLED"] as const)("ออเดอร์ที่ %s ยังเพิ่มได้", async (status) => {
    const { id } = await seedOrder({ status })
    await addNote(id).expect(201)
    expect(await notesOf(id)).toEqual(["ลูกค้าโทรมา"])
  })

  // ลบลูกค้าซ้ำไม่ได้ ข้อความที่บันทึกหลังการลบจึงไม่มีทางถูกล้างอีก
  it("ลูกค้าที่ถูกลบแล้วเพิ่มบันทึกไม่ได้ และส่งซ้ำก็ไม่ได้", async () => {
    const customer = await createCustomer({ phone: null, deletedAt: new Date() })
    const { id } = await seedOrder({ customerId: customer.id, status: "COMPLETED" })
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await addNote(id, { customerId: customer.id }).expect(409)
      expect(res.body.message).toBe("ข้อมูลลูกค้าของออเดอร์นี้ถูกลบแล้ว จึงเพิ่มบันทึกไม่ได้")
    }
    expect(await prisma.orderActivity.count()).toBe(0)
  })

  it("หาชื่อผู้ทำไม่ได้ต้องไม่บันทึก ไม่ใช่บันทึกแล้วตอบว่าไม่สำเร็จ", async () => {
    const { id } = await seedOrder()
    vi.spyOn(prisma.user, "findMany").mockRejectedValue(new Error("ฐานข้อมูลล่ม"))
    vi.spyOn(console, "error").mockImplementation(() => {})
    await addNote(id).expect(500)
    expect(await prisma.orderActivity.count()).toBe(0)
  })

  it("บันทึกที่ส่งก่อนการลบลูกค้าจะเสร็จ ไม่ถูกบันทึก", async () => {
    const customer = await createCustomer()
    const { id } = await seedOrder({ customerId: customer.id, status: "COMPLETED" })
    let sent: Promise<{ status: number }> | undefined

    await prisma.$transaction(async (tx) => {
      await tx.customer.update({
        where: { id: customer.id },
        data: { phone: null, deletedAt: new Date() },
      })
      sent = Promise.resolve(addNote(id, { customerId: customer.id }))
      await waitUntilBlocked()
    })

    expect((await sent)?.status).toBe(409)
    expect(await prisma.orderActivity.count()).toBe(0)
  })

  it("ส่งบันทึกพร้อมกับลบลูกค้า ไม่เหลือข้อความไว้ไม่ว่าใครได้ก่อน", async () => {
    const manager = await login("MANAGER")
    const customer = await createCustomer()
    const { id } = await seedOrder({ customerId: customer.id, status: "COMPLETED" })
    let sent: Promise<{ status: number }[]> | undefined

    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM customer WHERE id = ${customer.id}::uuid FOR UPDATE`
      const note = Promise.resolve(addNote(id, { customerId: customer.id }))
      await waitUntilBlocked(1)
      const erase = Promise.resolve(
        manager.agent.delete(`/api/v1/customers/${customer.id}`).send({ shownOrderIds: [id] }),
      )
      await waitUntilBlocked(2)
      sent = Promise.all([note, erase])
    })

    const [note, erase] = await sent!
    expect([201, 409]).toContain(note.status)
    expect(erase.status).toBe(204)
    expect(await prisma.orderActivity.count({ where: { note: { not: null } } })).toBe(0)
  })
})

describe("ส่งบันทึกภายในซ้ำ", () => {
  const noteBody = (body: Body = {}) => ({
    requestId: randomUUID(),
    note: "ลูกค้าโทรมา",
    customerId: null,
    ...body,
  })
  const send = (id: string, body: Body, session = staff) =>
    session.agent.post(`${PATH}/${id}/notes`).send(body)
  const countNotes = () => prisma.orderActivity.count({ where: { type: "NOTE" } })

  /** ให้ทุกคำขอผ่านการหา requestId เดิมไปแล้ว ก่อนปล่อยให้บันทึก */
  const sendTogether = async (ids: string[], body: Body) => {
    let sent: Promise<Awaited<ReturnType<typeof send>>>[] = []
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "order" FOR UPDATE`
      sent = ids.map((id) => Promise.resolve(send(id, body)))
      await waitUntilBlocked(ids.length)
    })
    return Promise.all(sent)
  }

  it("requestId เดิมได้บันทึกเดิมด้วย 200 ไม่เพิ่มรายการ", async () => {
    const { id } = await seedOrder()
    const body = noteBody()
    const first = await send(id, body).expect(201)

    const again = await send(id.toUpperCase(), { ...body, note: " ลูกค้าโทรมา " })
    expect(again.status).toBe(200)
    expect(again.body).toEqual(first.body)
    expect(await countNotes()).toBe(1)
  })

  it("ส่งพร้อมกันได้รายการเดียว", async () => {
    const { id } = await seedOrder()
    const results = await sendTogether([id, id], noteBody())

    expect(results.map(({ status }) => status).sort()).toEqual([200, 201])
    expect(results[0].body).toEqual(results[1].body)
    expect(await countNotes()).toBe(1)
  })

  it("ข้อความเดียวกันที่ตั้งใจส่งสองครั้งได้สองรายการ", async () => {
    const { id } = await seedOrder()
    await send(id, noteBody()).expect(201)
    await send(id, noteBody()).expect(201)
    expect(await countNotes()).toBe(2)
  })

  it.each(["ข้อความ", "ออเดอร์", "ผู้ใช้"])(
    "requestId เดิมแต่%sไม่ตรง ตอบ 409 และไม่คืนบันทึกเดิม",
    async (changed) => {
      const { id } = await seedOrder()
      const { id: otherId } = await seedOrder()
      const body = noteBody()
      await send(id, body).expect(201)

      const res = await send(
        changed === "ออเดอร์" ? otherId : id,
        changed === "ข้อความ" ? { ...body, note: "ข้อความใหม่" } : body,
        changed === "ผู้ใช้" ? await login("MANAGER") : staff,
      )
      expect(res.status).toBe(409)
      expect(res.body.message).toBe("รหัสคำขอนี้ถูกใช้กับรายการอื่นแล้ว กรุณาโหลดหน้าใหม่")
      expect(res.body).not.toHaveProperty("data")
      expect(await countNotes()).toBe(1)
    },
  )

  it("requestId เดียวกันของสองออเดอร์ที่มาพร้อมกัน บันทึกได้ออเดอร์เดียว", async () => {
    const orders = [await seedOrder(), await seedOrder()]
    const results = await sendTogether(
      orders.map(({ id }) => id),
      noteBody(),
    )

    expect(results.map(({ status }) => status).sort()).toEqual([201, 409])
    expect(await countNotes()).toBe(1)
  })

  it("ข้อมูลลูกค้าถูกลบหลังบันทึกแล้ว ส่งซ้ำยังได้รายการเดิมที่ข้อความถูกล้าง", async () => {
    const customer = await createCustomer()
    const { id } = await seedOrder({ customerId: customer.id, status: "COMPLETED" })
    const manager = await login("MANAGER")
    const body = noteBody({ customerId: customer.id })
    const first = await send(id, body).expect(201)
    await manager.agent
      .delete(`/api/v1/customers/${customer.id}`)
      .send({ shownOrderIds: [id] })
      .expect(204)

    const again = await send(id, body).expect(200)
    expect(again.body.data).toEqual({ ...first.body.data, note: null })
    expect(await countNotes()).toBe(1)
  })
})

describe("GET /orders/sellable-skus", () => {
  const search = async (query: Body = {}) =>
    (await staff.agent.get(`${PATH}/sellable-skus`).query(query).expect(200)).body.data

  it("ยอดจองนับเฉพาะออเดอร์ที่ยังไม่ตัดสต็อก และหน้าสต็อกเห็นเลขเดียวกัน", async () => {
    const sku = await createSku(4)
    const other = await createSku(0, "VANILLA")
    const statuses = [
      "PENDING",
      "CONFIRMED",
      "IN_PRODUCTION",
      "READY",
      "COMPLETED",
      "CANCELLED",
    ] as const
    for (const [index, status] of statuses.entries()) {
      const { id } = await create(
        orderBody({ items: [skuItem(sku.id, { quantity: 5 ** index }), skuItem(sku.id)] }),
      )
      await prisma.order.update({ where: { id }, data: { status } })
    }

    expect(await search()).toEqual([
      {
        id: sku.id,
        sku: "CHOC-1",
        productName: "CHOC-1",
        variantLabel: null,
        coverUrl: null,
        price: "350.00",
        stock: 4,
        reserved: 34,
      },
      expect.objectContaining({ id: other.id, stock: 0, reserved: 0 }),
    ])

    const stock = (await staff.agent.get("/api/v1/inventory").expect(200)).body.data as (Row & {
      stock: number
      reserved: number
    })[]
    expect(stock.map(({ id, stock, reserved }) => [id, stock, reserved])).toEqual(
      expect.arrayContaining([
        [sku.id, 4, 34],
        [other.id, 0, 0],
      ]),
    )
    const detail = await staff.agent.get(`/api/v1/inventory/${sku.id}`).expect(200)
    expect(detail.body.data).toMatchObject({ stock: 4, reserved: 34 })
  })

  it("ค้นด้วยชื่อสินค้าหรือรหัส SKU จำกัดจำนวน และไม่มีของที่ปิดขายหรือลบแล้ว", async () => {
    const byName = await createSku(1, "AAA-1")
    await prisma.product.update({ where: { id: byName.productId }, data: { name: "เค้กส้ม" } })
    const byCode = await createSku(1, "BBB-1")
    const hidden = await Promise.all(
      ["BBB-2", "BBB-3", "BBB-4", "BBB-5"].map((c) => createSku(1, c)),
    )
    const deletedAt = new Date()
    await prisma.productSku.update({ where: { id: hidden[0].id }, data: { status: "INACTIVE" } })
    await prisma.productSku.update({ where: { id: hidden[1].id }, data: { deletedAt } })
    await prisma.product.update({
      where: { id: hidden[2].productId },
      data: { status: "INACTIVE" },
    })
    await prisma.product.update({ where: { id: hidden[3].productId }, data: { deletedAt } })
    const ids = async (query: Body) => (await search(query)).map(({ id }: Row) => id)

    expect(await ids({ search: "ส้ม" })).toEqual([byName.id])
    expect(await ids({ search: "bbb" })).toEqual([byCode.id])
    expect(await ids({ limit: 1 })).toHaveLength(1)
  })
})
