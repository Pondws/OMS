import type { CustomerType } from "@/features/customer"
import { toReceiptBody } from "@/features/payment"
import { toThaiDateTime } from "@/lib/day"
import { toSatang } from "@/lib/satang"

import { parseQuantity } from "./order-form.items"
import { getFormReceipt } from "./order-form.payment"
import type { OrderFormItem, OrderFormValues } from "./order-form.values"
import type { OrderType } from "./order.types"

const toPayloadItem = (item: OrderFormItem): OrderType.CreateBody["items"][number] => {
  const amount = { unitPrice: item.unitPrice.trim(), quantity: parseQuantity(item.quantity) }
  if (item.type === "SKU") return { type: item.type, skuId: item.skuId, ...amount }
  const { type, name, details, cakeMessage, images } = item
  return { type, name, details, cakeMessage, ...amount, imagePaths: images.map(({ path }) => path) }
}

const toRecipient = (values: OrderFormValues, address: CustomerType.Address | null) => {
  if (values.fulfillment === "DELIVERY") {
    return {
      fulfillment: values.fulfillment,
      customerId: values.customerId,
      recipientName: address?.recipientName ?? "",
      recipientPhone: address?.recipientPhone ?? "",
      address: address?.address ?? "",
      postalCode: address?.postalCode ?? null,
      deliveryFee: values.deliveryFee.trim(),
    }
  }
  return values.customerType === "WALK_IN"
    ? {
        fulfillment: "PICKUP" as const,
        customerName: values.walkInName,
        customerPhone: values.walkInPhone,
      }
    : { fulfillment: "PICKUP" as const, customerId: values.customerId }
}

type Options = {
  requestId: string
  /** ที่อยู่ล่าสุดของที่เลือกไว้ */
  address: CustomerType.Address | null
}

const toPayment = (values: OrderFormValues) => {
  // เหตุผลถูกส่งเมื่อยอดต่ำกว่ามัดจำ ซึ่งผ่านการตรวจมาได้เฉพาะคนที่มีสิทธิ์
  const form = getFormReceipt(values, true)
  return form && { payment: toReceiptBody(form.receipt, form.limits) }
}

/** ใช้กับค่าที่ผ่านการตรวจทุกขั้นแล้วเท่านั้น */
export const buildOrderPayload = (
  values: OrderFormValues,
  { requestId, address }: Options,
): OrderType.CreateBody => ({
  requestId,
  // ค่าว่างไม่ผ่านการตรวจขั้นลูกค้า
  channel: values.channel as OrderType.Channel,
  dueAt: toThaiDateTime(values.dueDay, values.dueTime),
  items: values.items.map(toPayloadItem),
  discount: values.discount.trim() || "0",
  ...(toSatang(values.discount) > 0 && { discountReason: values.discountReason }),
  allergyNote: values.allergyNote,
  instructions: values.instructions,
  ...toRecipient(values, address),
  ...toPayment(values),
})
