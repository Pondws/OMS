import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { MAX_AMOUNT } from "../../shared/schemas/money"
import { skuLabelSelect } from "../inventory/inventory.select"
import { variantLabel } from "../inventory/variant-label"
import { orderTotals } from "./order.money"
import type { CreateOrder, OrderItemInput, UpdateOrder } from "./order.schema"

const skuSelect = {
  ...skuLabelSelect,
  price: true,
  status: true,
  product: { select: { ...skuLabelSelect.product.select, status: true } },
} satisfies Prisma.ProductSkuSelect

type SkuRow = Prisma.ProductSkuGetPayload<{ select: typeof skuSelect }>
type RefusalReason = "NOT_FOUND" | "DELETED" | "INACTIVE" | "PRICE_CHANGED"

export const lockSkus = async (tx: Prisma.TransactionClient, ids: string[]) => {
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

const refusalOf = (
  sku: SkuRow | undefined,
  shownPrice: string | null,
): RefusalReason | undefined => {
  if (!sku) return "NOT_FOUND"
  if (sku.deletedAt ?? sku.product.deletedAt) return "DELETED"
  if (sku.status !== "ACTIVE" || sku.product.status !== "ACTIVE") return "INACTIVE"
  if (shownPrice !== null && !sku.price.equals(shownPrice)) return "PRICE_CHANGED"
}

export type WantedSku = {
  /** ตำแหน่งในรายการที่ส่งมา */
  index: number
  skuId: string
  /** ราคาที่หน้าเว็บแสดง null = รายการเดิมที่เพิ่มจำนวน ซึ่งใช้ราคาเดิมเสมอ */
  shownPrice: string | null
}

export const assertSellable = (wanted: WantedSku[], skus: Map<string, SkuRow>) => {
  const refused = wanted.flatMap(({ index, skuId, shownPrice }) => {
    const sku = skus.get(skuId)
    const reason = refusalOf(sku, shownPrice)
    if (!reason) return []
    const currentPrice = reason === "DELETED" ? null : (sku?.price.toFixed(2) ?? null)
    return [{ index, skuId, reason, currentPrice }]
  })
  if (refused.length) {
    throw new AppError(409, "ราคาหรือสถานะของสินค้าเปลี่ยนไปแล้ว กรุณาตรวจสอบรายการ", undefined, {
      items: refused,
    })
  }
}

/** คัดลอกชื่อและราคาลงรายการ แก้สินค้าทีหลังออเดอร์เก่าจึงไม่เปลี่ยน */
export const toLine = (item: OrderItemInput, skus: Map<string, SkuRow>) => {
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

export const customerFieldsOf = async (
  tx: Prisma.TransactionClient,
  body: CreateOrder | UpdateOrder,
) => {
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

export const totalsOf = (
  lines: { unitPrice: Prisma.Decimal; quantity: number }[],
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

export const deliveryFieldsOf = (body: CreateOrder | UpdateOrder) =>
  body.fulfillment === "DELIVERY"
    ? {
        recipientName: body.recipientName,
        recipientPhone: body.recipientPhone,
        address: body.address,
        postalCode: body.postalCode,
        deliveryFee: new Prisma.Decimal(body.deliveryFee),
      }
    : { deliveryFee: new Prisma.Decimal(0) }
