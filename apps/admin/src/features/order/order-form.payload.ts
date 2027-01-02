import type { CustomerType } from "@/features/customer"
import { toReceiptBody } from "@/features/payment"
import { toThaiDateTime } from "@/lib/day"
import { toSatang } from "@/lib/satang"

import { parseQuantity } from "./order-form.items"
import { getFormReceipt } from "./order-form.payment"
import { isDueSame, type SavedOrder } from "./order-form.saved"
import type {
  CustomItem,
  OrderFormItem,
  OrderFormValues,
  SetItem,
  SkuItem,
} from "./order-form.values"
import type { OrderType } from "./order.types"

const toAmount = (item: OrderFormItem) => ({
  unitPrice: item.unitPrice.trim(),
  quantity: parseQuantity(item.quantity),
})

const toSkuItem = (item: SkuItem) => ({
  type: item.type,
  skuId: item.skuId,
  ...toAmount(item),
})

const toCustomItem = (item: CustomItem) => ({
  type: item.type,
  name: item.name,
  details: item.details,
  cakeMessage: item.cakeMessage,
  ...toAmount(item),
  imagePaths: item.images.map(({ path }) => path),
})

const toSetBody = (item: SetItem) => ({
  type: item.type,
  setId: item.setId,
  setUpdatedAt: item.set.updatedAt,
  quantity: parseQuantity(item.quantity),
  choices: item.choices,
})

/** ออเดอร์ใหม่ไม่มีรายการที่บันทึกแล้ว */
const toNewItem = (item: OrderFormItem): OrderType.CreateBody["items"] => {
  if (item.type === "SAVED_SET") return []
  if (item.type === "SET") return [toSetBody(item)]
  return [item.type === "SKU" ? toSkuItem(item) : toCustomItem(item)]
}

const toEditedItem = (item: OrderFormItem): OrderType.UpdateBody["items"][number] => {
  if (item.type === "CUSTOM")
    return { ...toCustomItem(item), ...(item.saved && { id: item.saved.id }) }
  if (item.type === "SET") {
    return { ...toSetBody(item), ...(item.saved && { id: item.saved.saved.id }) }
  }
  const quantity = parseQuantity(item.quantity)
  if (item.type === "SAVED_SET") return { type: item.type, id: item.saved.id, quantity }
  if (!item.saved) return toSkuItem(item)
  return { type: "SAVED_SKU", id: item.saved.id, quantity }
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

const toContent = (values: OrderFormValues, address: CustomerType.Address | null) => ({
  // ค่าว่างไม่ผ่านการตรวจขั้นลูกค้า
  channel: values.channel as OrderType.Channel,
  discount: values.discount.trim() || "0",
  ...(toSatang(values.discount) > 0 && { discountReason: values.discountReason }),
  allergyNote: values.allergyNote,
  instructions: values.instructions,
  ...toRecipient(values, address),
})

const toPayment = (values: OrderFormValues) => {
  // เหตุผลถูกส่งเมื่อยอดต่ำกว่ามัดจำ ซึ่งผ่านการตรวจมาได้เฉพาะคนที่มีสิทธิ์
  const form = getFormReceipt(values, true)
  return form && { payment: toReceiptBody(form.receipt, form.limits) }
}

type Options = {
  requestId: string
  /** ที่อยู่ล่าสุดของที่เลือกไว้ */
  address: CustomerType.Address | null
}

/** ใช้กับค่าที่ผ่านการตรวจทุกขั้นแล้วเท่านั้น */
export const buildOrderPayload = (
  values: OrderFormValues,
  { requestId, address }: Options,
): OrderType.CreateBody => ({
  requestId,
  dueAt: toThaiDateTime(values.dueDay, values.dueTime),
  items: values.items.flatMap(toNewItem),
  ...toContent(values, address),
  ...toPayment(values),
})

type EditOptions = Pick<Options, "address"> & { saved: SavedOrder }

/** ใช้กับค่าที่ผ่านการตรวจทุกขั้นแล้วเท่านั้น ส่งเนื้อหาทั้งออเดอร์ เพราะช่องที่ไม่ส่งจะถูกล้าง */
export const buildUpdatePayload = (
  values: OrderFormValues,
  { saved, address }: EditOptions,
): OrderType.UpdateBody => ({
  updatedAt: saved.updatedAt,
  // ฟอร์มไม่แสดงวินาที ถ้าสร้างใหม่จากที่แสดง เวลาที่ไม่ได้แก้จะเปลี่ยนไป
  dueAt: isDueSame(values, saved) ? saved.dueAt : toThaiDateTime(values.dueDay, values.dueTime),
  items: values.items.map(toEditedItem),
  ...toContent(values, address),
})
