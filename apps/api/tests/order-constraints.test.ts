import { randomUUID } from "node:crypto"
import { beforeEach, describe, expect, it } from "vitest"

import type { Prisma } from "../generated/prisma/client"
import { createSku, errorOf, prisma, resetShop } from "./helpers/db"

beforeEach(resetShop)

const PHONE = "0812345678"
const userId = randomUUID()

const createCustomer = (data: Partial<Prisma.CustomerUncheckedCreateInput> = {}) =>
  prisma.customer.create({ data: { name: "สมใจ", phone: PHONE, ...data } })

const createOrder = (data: Partial<Prisma.OrderUncheckedCreateInput> = {}) =>
  prisma.order.create({
    data: {
      requestId: randomUUID(),
      channel: "STORE",
      fulfillment: "PICKUP",
      dueAt: new Date("2027-01-15T09:00:00Z"),
      itemsTotal: "100.00",
      total: "100.00",
      createdById: userId,
      ...data,
    },
  })

const customItem = {
  type: "CUSTOM",
  name: "เค้กวันเกิด",
  unitPrice: "100.00",
  quantity: 1,
} as const

const createItem = async (data: Partial<Prisma.OrderItemUncheckedCreateInput> = {}) => {
  const { id: orderId } = await createOrder()
  return prisma.orderItem.create({ data: { orderId, ...customItem, ...data } })
}

const createPayment = (orderId: string, data: Partial<Prisma.PaymentUncheckedCreateInput> = {}) =>
  prisma.payment.create({
    data: {
      orderId,
      requestId: randomUUID(),
      kind: "RECEIPT",
      method: "CASH",
      status: "CONFIRMED",
      amount: "50.00",
      createdById: userId,
      ...data,
    },
  })

const badRequest = (message: string) => ({ status: 400, message })
const conflict = (message: string) => ({ status: 409, message })
const deleteBlocked = { code: "P2003" }

describe("customer", () => {
  it("ชื่อว่างถูกปฏิเสธ", async () => {
    expect(await errorOf(createCustomer({ name: " " }))).toEqual(badRequest("ชื่อต้องไม่ว่าง"))
  })

  it.each(["", "12345678", "12345678901", "081-234567", "๐๘๑๒๓๔๕๖๗๘", `${PHONE}\n`, "ลบแล้ว"])(
    "เบอร์ %j ถูกปฏิเสธ",
    async (phone) => {
      expect(await errorOf(createCustomer({ phone }))).toEqual(
        badRequest("เบอร์โทรต้องเป็นตัวเลข 9–10 หลัก"),
      )
    },
  )

  it("เบอร์ 9 และ 10 หลักบันทึกได้", async () => {
    await createCustomer({ phone: "021234567" })
    await createCustomer({ phone: PHONE })
  })

  it("เบอร์ว่างได้เฉพาะคนที่ลบแล้ว", async () => {
    expect(await errorOf(createCustomer({ phone: null }))).toEqual(badRequest("ต้องมีเบอร์โทร"))
    await createCustomer({ phone: null, deletedAt: new Date() })
    await createCustomer({ phone: null, deletedAt: new Date() })
  })

  it("เบอร์ซ้ำถูกปฏิเสธเฉพาะในกลุ่มที่ยังไม่ลบ", async () => {
    await createCustomer({ deletedAt: new Date() })
    await createCustomer({ deletedAt: new Date() })
    await createCustomer()
    expect(await errorOf(createCustomer())).toEqual(conflict("เบอร์โทรนี้ถูกใช้แล้ว"))
  })
})

describe("customer_address", () => {
  const create = (customerId: string, isDefault: boolean) =>
    prisma.customerAddress.create({
      data: {
        customerId,
        isDefault,
        recipientName: "สมใจ",
        recipientPhone: PHONE,
        address: "1 ถนนสุขุมวิท",
      },
    })

  it("ที่อยู่หลักได้ 1 ที่ต่อคน", async () => {
    const [a, b] = [await createCustomer(), await createCustomer({ phone: "0898765432" })]

    await create(a.id, true)
    await create(b.id, true)
    await create(a.id, false)
    await create(a.id, false)
    expect(await errorOf(create(a.id, true))).toEqual(conflict("มีที่อยู่หลักอยู่แล้ว"))
  })

  it("ลบลูกค้าแล้วที่อยู่ถูกลบตาม", async () => {
    const [a, b] = [await createCustomer(), await createCustomer({ phone: "0898765432" })]
    await create(a.id, true)
    const kept = await create(b.id, true)

    await prisma.customer.delete({ where: { id: a.id } })
    expect(await prisma.customerAddress.findMany({ select: { id: true } })).toEqual([
      { id: kept.id },
    ])
  })
})

describe("order", () => {
  it("เลขเริ่มที่ 1001 และข้ามได้เมื่อบันทึกไม่สำเร็จ", async () => {
    expect((await createOrder()).number).toBe(1001)
    expect(await errorOf(createOrder({ total: "1.00" }))).toBeDefined()
    expect((await createOrder()).number).toBe(1003)
  })

  it("เลขซ้ำถูกปฏิเสธ", async () => {
    const { number } = await createOrder()
    expect(await errorOf(createOrder({ number }))).toEqual(conflict("ข้อมูลนี้ซ้ำกับรายการที่มีอยู่แล้ว"))
  })

  it("request_id ซ้ำถูกปฏิเสธ", async () => {
    const { requestId } = await createOrder()
    expect(await errorOf(createOrder({ requestId }))).toEqual(conflict("รายการนี้ถูกบันทึกไปแล้ว"))
  })

  it("INSERT ที่ไม่ส่งคอลัมน์ที่มีค่าเริ่มต้นได้ค่าจากฐานข้อมูล", async () => {
    // Prisma ใส่ค่าเริ่มต้นให้เอง จึงต้องใช้ SQL ตรงเพื่อตรวจค่าของฐานข้อมูล
    await prisma.$executeRaw`
      INSERT INTO "order" (
        id, request_id, channel, fulfillment, due_at, items_total, total, created_by_id, updated_at
      ) VALUES (
        ${randomUUID()}::uuid, ${randomUUID()}::uuid, 'STORE', 'PICKUP', now(), 100, 100,
        ${userId}::uuid, now()
      )
    `
    const order = await prisma.order.findFirstOrThrow()
    expect(order).toMatchObject({ number: 1001, status: "PENDING", customerId: null })
    const { discount, deliveryFee, receivedAmount, refundedAmount } = order
    expect([discount, deliveryFee, receivedAmount, refundedAmount].map(Number)).toEqual([
      0, 0, 0, 0,
    ])
  })

  const delivery = {
    fulfillment: "DELIVERY",
    recipientName: "สมใจ",
    recipientPhone: PHONE,
    address: "1 ถนนสุขุมวิท",
  } as const

  it.each([
    { recipientName: null },
    { recipientPhone: null },
    { address: null },
    { recipientName: " " },
    { recipientPhone: "" },
    { address: " " },
  ])("จัดส่งที่มี %j ถูกปฏิเสธ", async (missing) => {
    expect(await errorOf(createOrder({ ...delivery, ...missing }))).toEqual(
      badRequest("จัดส่งต้องมีชื่อผู้รับ เบอร์โทร และที่อยู่"),
    )
  })

  it("จัดส่งที่ข้อมูลครบบันทึกได้ และใส่ ลบแล้ว แทนข้อมูลส่วนตัวได้", async () => {
    const { id } = await createOrder({ ...delivery, customerName: "สมใจ", customerPhone: PHONE })
    const erased = "ลบแล้ว"
    await prisma.order.update({
      where: { id },
      data: {
        customerName: erased,
        customerPhone: erased,
        recipientName: erased,
        recipientPhone: erased,
        address: erased,
      },
    })
  })

  const DISCOUNT_MESSAGE = "ส่วนลดต้องไม่ติดลบ และไม่เกินราคารวมของรายการ"

  it.each([
    [{ discount: "-1.00", total: "101.00" }, DISCOUNT_MESSAGE],
    // ยอดรวมยังเป็นบวกเพราะค่าส่ง แต่ส่วนลดเกินราคาของ
    [{ discount: "100.01", deliveryFee: "50.00", total: "49.99" }, DISCOUNT_MESSAGE],
    [{ itemsTotal: "-1.00", total: "-1.00" }, DISCOUNT_MESSAGE],
    [{ deliveryFee: "-1.00", total: "99.00" }, "ค่าส่งต้องไม่ติดลบ"],
    [{ total: "100.01" }, "ข้อมูลไม่ถูกต้อง"],
    [{ discount: "10.00", deliveryFee: "50.00", total: "160.00" }, "ข้อมูลไม่ถูกต้อง"],
    [{ receivedAmount: "-1.00" }, "ยอดคืนต้องไม่ติดลบ และไม่เกินยอดที่รับแล้ว"],
    [{ refundedAmount: "-1.00" }, "ยอดคืนต้องไม่ติดลบ และไม่เกินยอดที่รับแล้ว"],
    [{ receivedAmount: "50.00", refundedAmount: "50.01" }, "ยอดคืนต้องไม่ติดลบ และไม่เกินยอดที่รับแล้ว"],
  ])("ยอดเงิน %j ถูกปฏิเสธ", async (amounts, message) => {
    expect(await errorOf(createOrder(amounts))).toEqual(badRequest(message))
  })

  it.each([
    { discount: "10.25", deliveryFee: "60.10", total: "149.85" },
    { discount: "100.00", total: "0.00" },
    { receivedAmount: "150.00", refundedAmount: "150.00" },
  ])("ยอดเงิน %j บันทึกได้", async (amounts) => {
    await createOrder(amounts)
  })
})

describe("order_item", () => {
  it("SKU ต้องมี sku_id และเค้กสั่งทำต้องไม่มี", async () => {
    const { id: skuId } = await createSku(1)
    const expected = badRequest("ข้อมูลไม่ถูกต้อง")

    expect(await errorOf(createItem({ type: "SKU", skuId: null }))).toEqual(expected)
    expect(await errorOf(createItem({ type: "CUSTOM", skuId }))).toEqual(expected)
    await createItem({ type: "SKU", skuId })
    await createItem({ type: "CUSTOM", skuId: null })
  })

  it.each([
    [{ quantity: 0 }, "จำนวนต้องมากกว่า 0"],
    [{ quantity: -1 }, "จำนวนต้องมากกว่า 0"],
    [{ unitPrice: "-0.01" }, "ราคาต้องไม่ติดลบ"],
    [{ name: " " }, "ชื่อต้องไม่ว่าง"],
  ])("รายการ %j ถูกปฏิเสธ", async (data, message) => {
    expect(await errorOf(createItem(data))).toEqual(badRequest(message))
  })
})

describe("order_item_image", () => {
  it("path ซ้ำถูกปฏิเสธ แม้อยู่คนละรายการ", async () => {
    const [a, b] = [await createItem(), await createItem()]
    const path = `references/${randomUUID()}.webp`

    await prisma.orderItemImage.create({ data: { itemId: a.id, path } })
    expect(await errorOf(prisma.orderItemImage.create({ data: { itemId: b.id, path } }))).toEqual(
      conflict("มีรูปที่ถูกใช้ในออเดอร์อื่นแล้ว กรุณาอัปโหลดใหม่"),
    )
  })
})

describe("order_activity", () => {
  const createActivity = (orderId: string, paymentId: string) =>
    prisma.orderActivity.create({
      data: { orderId, paymentId, type: "PAYMENT_RECEIVED", createdById: userId },
      include: { payment: true },
    })

  it("ผูกกับรายการเงินได้ และรายการเงินนั้นลบไม่ได้", async () => {
    const { id: orderId } = await createOrder()
    const { id } = await createPayment(orderId)

    expect((await createActivity(orderId, id)).payment?.id).toBe(id)
    await expect(prisma.payment.delete({ where: { id } })).rejects.toMatchObject(deleteBlocked)
  })

  it("ผูกกับรายการเงินที่ไม่มีจริงไม่ได้", async () => {
    const { id: orderId } = await createOrder()
    await expect(createActivity(orderId, randomUUID())).rejects.toMatchObject({ code: "P2003" })
  })
})

describe("payment", () => {
  it.each(["0", "-1.00"])("ยอด %s ถูกปฏิเสธ", async (amount) => {
    const { id } = await createOrder()
    expect(await errorOf(createPayment(id, { amount }))).toEqual(badRequest("จำนวนเงินต้องมากกว่า 0"))
  })

  it("request_id ซ้ำถูกปฏิเสธ", async () => {
    const { id } = await createOrder()
    const { requestId } = await createPayment(id)
    expect(await errorOf(createPayment(id, { requestId }))).toEqual(conflict("รายการนี้ถูกบันทึกไปแล้ว"))
  })
})

describe("การลบ", () => {
  it("ลบ SKU ที่อยู่ในออเดอร์ไม่ได้ รวมถึงการลบสินค้าที่ลบ SKU ตาม", async () => {
    const { id: skuId, productId } = await createSku(1)
    await createItem({ type: "SKU", skuId })

    await expect(prisma.productSku.delete({ where: { id: skuId } })).rejects.toMatchObject(
      deleteBlocked,
    )
    await expect(prisma.product.delete({ where: { id: productId } })).rejects.toMatchObject(
      deleteBlocked,
    )
  })

  it("ลบลูกค้าที่มีออเดอร์ไม่ได้", async () => {
    const { id } = await createCustomer()
    await createOrder({ customerId: id })
    await expect(prisma.customer.delete({ where: { id } })).rejects.toMatchObject(deleteBlocked)
  })

  it("ลบออเดอร์ที่มีรายการเงินหรือประวัติสต็อกไม่ได้", async () => {
    const { id: skuId } = await createSku(1)
    const [paid, shipped] = [await createOrder(), await createOrder()]
    await createPayment(paid.id)
    await prisma.stockMovement.create({
      data: { skuId, orderId: shipped.id, delta: -1, stockAfter: 0, reason: "SALE" },
    })

    for (const { id } of [paid, shipped]) {
      await expect(prisma.order.delete({ where: { id } })).rejects.toMatchObject(deleteBlocked)
    }
  })

  it("ลบออเดอร์แล้วรายการ รูป และประวัติถูกลบตาม", async () => {
    const { id } = await createOrder({
      items: {
        create: {
          ...customItem,
          images: { create: { path: `references/${randomUUID()}.webp` } },
        },
      },
      activities: { create: { type: "CREATED", createdById: userId } },
    })
    const counts = () =>
      Promise.all([
        prisma.orderItem.count(),
        prisma.orderItemImage.count(),
        prisma.orderActivity.count(),
      ])

    expect(await counts()).toEqual([1, 1, 1])
    await prisma.order.delete({ where: { id } })
    expect(await counts()).toEqual([0, 0, 0])
  })
})
