import { randomUUID } from "node:crypto"

import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { hasPermission } from "../../permissions"
import { startOfThaiDay } from "../../utils/thai-day"
import { lockCustomer } from "../customer/lock-customer"
import { skuLabelSelect } from "../inventory/inventory.select"
import { variantLabel } from "../inventory/variant-label"
import { ledgerSelect, type Actor } from "../payment/order-ledger"
import { saveReceipt } from "../payment/record-payment"
import { orderTotals } from "./order.money"
import type { CreateOrder, OrderItemInput } from "./order.schema"

/** มากสุดที่ Decimal(12,2) เก็บได้ */
const MAX_AMOUNT = "9999999999.99"

const createdSelect = { id: true, number: true } satisfies Prisma.OrderSelect
const savedSelect = { ...ledgerSelect, ...createdSelect } satisfies Prisma.OrderSelect

const skuSelect = {
  ...skuLabelSelect,
  price: true,
  status: true,
  product: { select: { ...skuLabelSelect.product.select, status: true } },
} satisfies Prisma.ProductSkuSelect

type SkuRow = Prisma.ProductSkuGetPayload<{ select: typeof skuSelect }>
type RefusalReason = "NOT_FOUND" | "DELETED" | "INACTIVE" | "PRICE_CHANGED"

const lockSkus = async (tx: Prisma.TransactionClient, ids: string[]) => {
  if (!ids.length) return new Map<string, SkuRow>()
  // การบันทึกรายการล็อก SKU ผ่าน foreign key อยู่แล้ว ล็อกเองก่อนเพื่อให้เรียงแบบเดียวกับการตัดสต็อก
  // ไม่งั้นการสร้างออเดอร์กับการตัดสต็อกหรือแก้สินค้าอาจรอกันเป็นวง
  await tx.$queryRaw`
    SELECT id FROM product_sku WHERE id = ANY(${ids}::uuid[])
    ORDER BY product_id, id FOR KEY SHARE
  `
  const skus = await tx.productSku.findMany({ where: { id: { in: ids } }, select: skuSelect })
  return new Map(skus.map((sku) => [sku.id, sku]))
}

const refusalOf = (sku: SkuRow | undefined, shownPrice: string): RefusalReason | undefined => {
  if (!sku) return "NOT_FOUND"
  if (sku.deletedAt ?? sku.product.deletedAt) return "DELETED"
  if (sku.status !== "ACTIVE" || sku.product.status !== "ACTIVE") return "INACTIVE"
  if (!sku.price.equals(shownPrice)) return "PRICE_CHANGED"
}

const assertSellable = (items: OrderItemInput[], skus: Map<string, SkuRow>) => {
  const refused = items.flatMap((item, index) => {
    if (item.type !== "SKU") return []
    const sku = skus.get(item.skuId)
    const reason = refusalOf(sku, item.unitPrice)
    if (!reason) return []
    const currentPrice = reason === "DELETED" ? null : (sku?.price.toFixed(2) ?? null)
    return [{ index, skuId: item.skuId, reason, currentPrice }]
  })
  if (refused.length) {
    throw new AppError(409, "ราคาหรือสถานะของสินค้าเปลี่ยนไปแล้ว กรุณาตรวจสอบรายการ", undefined, {
      items: refused,
    })
  }
}

/** คัดลอกชื่อและราคาลงรายการ แก้สินค้าทีหลังออเดอร์เก่าจึงไม่เปลี่ยน */
const toLine = (item: OrderItemInput, skus: Map<string, SkuRow>) => {
  if (item.type === "CUSTOM") {
    const { imagePaths, ...fields } = item
    return { ...fields, unitPrice: new Prisma.Decimal(item.unitPrice), imagePaths }
  }
  const sku = skus.get(item.skuId)!
  return {
    type: item.type,
    skuId: sku.id,
    name: sku.product.name,
    variantLabel: variantLabel(sku) || null,
    skuCode: sku.sku,
    unitPrice: sku.price,
    quantity: item.quantity,
    imagePaths: [],
  }
}

const customerFieldsOf = async (tx: Prisma.TransactionClient, body: CreateOrder) => {
  if (body.customerId) {
    const { name, phone } = await tx.customer.findUniqueOrThrow({
      where: { id: body.customerId },
      select: { name: true, phone: true },
    })
    return { customerId: body.customerId, customerName: name, customerPhone: phone }
  }
  return body.fulfillment === "PICKUP"
    ? { customerName: body.customerName, customerPhone: body.customerPhone }
    : {}
}

const totalsOf = (
  lines: ReturnType<typeof toLine>[],
  discount: Prisma.Decimal,
  deliveryFee: Prisma.Decimal,
) => {
  const totals = orderTotals({ lines, discount, deliveryFee })
  if (totals.itemsTotal.gt(MAX_AMOUNT) || totals.total.gt(MAX_AMOUNT)) {
    throw new AppError(400, "ยอดรวมของออเดอร์สูงเกินกว่าที่ระบบรองรับ", "items")
  }
  if (discount.gt(totals.itemsTotal)) {
    throw new AppError(400, "ส่วนลดต้องไม่เกินราคารวมของรายการ", "discount")
  }
  return totals
}

const saveOrder = (actor: Actor, body: CreateOrder) =>
  prisma.$transaction(async (tx) => {
    if (body.dueAt < startOfThaiDay(new Date())) {
      throw new AppError(400, "วันรับต้องไม่ก่อนวันนี้", "dueAt")
    }

    const discount = new Prisma.Decimal(body.discount)
    const deliveryFee = new Prisma.Decimal(body.fulfillment === "DELIVERY" ? body.deliveryFee : "0")
    const delivery =
      body.fulfillment === "DELIVERY"
        ? {
            recipientName: body.recipientName,
            recipientPhone: body.recipientPhone,
            address: body.address,
            postalCode: body.postalCode,
          }
        : {}

    if (body.customerId) await lockCustomer(tx, body.customerId)
    const customer = await customerFieldsOf(tx, body)

    const skus = await lockSkus(
      tx,
      body.items.flatMap((item) => (item.type === "SKU" ? [item.skuId] : [])),
    )
    assertSellable(body.items, skus)
    const lines = body.items.map((item) => toLine(item, skus))

    const order = await tx.order.create({
      data: {
        requestId: body.requestId,
        channel: body.channel,
        fulfillment: body.fulfillment,
        dueAt: body.dueAt,
        ...customer,
        ...delivery,
        ...totalsOf(lines, discount, deliveryFee),
        discount,
        discountReason: discount.isZero() ? null : body.discountReason,
        deliveryFee,
        allergyNote: body.allergyNote,
        instructions: body.instructions,
        createdById: actor.id,
        activities: { create: { type: "CREATED", createdById: actor.id } },
      },
      select: savedSelect,
    })

    const items = lines.map((line) => ({ id: randomUUID(), ...line }))
    await tx.orderItem.createMany({
      data: items.map(({ imagePaths: _, ...item }, sortOrder) => ({
        ...item,
        orderId: order.id,
        sortOrder,
      })),
    })
    await tx.orderItemImage.createMany({
      data: items.flatMap(({ id, imagePaths }) =>
        imagePaths.map((path, sortOrder) => ({ itemId: id, path, sortOrder })),
      ),
    })
    if (body.payment) {
      // ใช้ requestId ของออเดอร์ เพราะบันทึกพร้อมกันเสมอ ส่งซ้ำจึงไม่มีทางได้เงินเพิ่ม
      await saveReceipt(tx, actor, order, body.requestId, body.payment, "payment.")
    }
    return { id: order.id, number: order.number }
  })

const findByRequestId = (requestId: string) =>
  prisma.order.findUnique({ where: { requestId }, select: createdSelect })

/** ต้องหาออเดอร์เดิมก่อนตรวจอย่างอื่น เพราะตอนส่งซ้ำ ราคาหรือวันอาจใช้ไม่ได้แล้ว */
export const createOrder = async (actor: Actor, body: CreateOrder) => {
  // route นี้เช็กแค่สิทธิ์ออเดอร์ แต่เงินมีสิทธิ์ของตัวเอง
  if (body.payment && !hasPermission(actor.role, "payment", "edit")) {
    throw new AppError(403, "คุณไม่มีสิทธิ์บันทึกเงิน")
  }
  const existing = await findByRequestId(body.requestId)
  if (existing) return { order: existing, isNew: false }

  try {
    return { order: await saveOrder(actor, body), isNew: true }
  } catch (error) {
    // คำขอเดียวกันที่ส่งมาพร้อมกันอาจบันทึกสำเร็จไปแล้ว ไม่ว่าคำขอนี้จะไม่ผ่านเพราะอะไร
    const saved = await findByRequestId(body.requestId).catch(() => null)
    if (!saved) throw error
    return { order: saved, isNew: false }
  }
}
