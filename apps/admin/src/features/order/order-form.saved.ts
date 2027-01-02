import type { CustomerType } from "@/features/customer"
import { toThaiDay, toThaiTime } from "@/lib/day"
import { satangToText, toSatang } from "@/lib/satang"

import {
  getInitialValues,
  type OrderFormItem,
  type OrderFormValues,
  type SkuItem,
} from "./order-form.values"
import type { OrderType } from "./order.types"

/** ออเดอร์ตอนที่ฟอร์มแก้ไขเปิดขึ้นมา */
export type SavedOrder = {
  updatedAt: string
  dueAt: string
  dueDay: string
  dueTime: string
  /** ชื่อและเบอร์ที่คัดลอกไว้ตอนสั่ง null = ลูกค้าหน้าร้าน */
  customer: { id: string; name: string | null; phone: string | null } | null
  /** null = รับที่ร้าน */
  address: CustomerType.Address | null
  skuItems: SkuItem[]
  /** สต็อกของแต่ละ SKU ในออเดอร์ หักยอดจองของออเดอร์อื่น ไม่นับที่ออเดอร์นี้จองไว้เอง */
  available: Record<string, number>
}

export const isDueSame = (
  values: Pick<OrderFormValues, "dueDay" | "dueTime">,
  saved: Pick<SavedOrder, "dueDay" | "dueTime">,
) => values.dueDay === saved.dueDay && values.dueTime === saved.dueTime

const getSavedDue = ({ dueAt }: OrderType.Detail) => {
  const time = Date.parse(dueAt)
  return { dueDay: toThaiDay(time), dueTime: toThaiTime(time) }
}

const getSavedAddress = (order: OrderType.Detail): CustomerType.Address | null =>
  order.fulfillment === "DELIVERY"
    ? {
        // ออเดอร์คัดลอกที่อยู่มา ไม่รู้ว่ามาจากที่อยู่ไหนของลูกค้า
        id: "saved-address",
        label: "ที่อยู่เดิมในออเดอร์",
        recipientName: order.recipientName ?? "",
        recipientPhone: order.recipientPhone ?? "",
        address: order.address ?? "",
        postalCode: order.postalCode,
        isDefault: false,
      }
    : null

const getSavedAvailable = ({ items }: OrderType.Detail) =>
  Object.fromEntries(
    items.flatMap(({ skuId, sale, components }) => [
      ...(skuId && sale ? [[skuId, sale.available] as const] : []),
      ...components.flatMap((component) =>
        component.available === null ? [] : [[component.skuId, component.available] as const],
      ),
    ]),
  )

export const getSavedOrder = (order: OrderType.Detail): SavedOrder => ({
  updatedAt: order.updatedAt,
  dueAt: order.dueAt,
  ...getSavedDue(order),
  customer: order.customer && {
    id: order.customer.id,
    name: order.customerName,
    phone: order.customerPhone,
  },
  address: getSavedAddress(order),
  skuItems: order.items.map(toFormItem).filter((item) => item.type === "SKU"),
  available: getSavedAvailable(order),
})

/** ตรงกับ `updateOrder` ของ API ซึ่งล้างบันทึกภายในเมื่อออเดอร์ย้ายจากลูกค้าเดิม */
export const isCustomerReplaced = (
  { customerType, customerId }: Pick<OrderFormValues, "customerType" | "customerId">,
  { customer }: SavedOrder,
) => !!customer && (customerType === "WALK_IN" || customerId !== customer.id)

/** ออเดอร์เก็บชื่อตอนสั่งไว้ตราบใดที่ไม่เปลี่ยนลูกค้า แม้ลูกค้าเปลี่ยนชื่อไปแล้ว */
export const getSavedNameText = (
  saved: SavedOrder | undefined,
  current: Pick<CustomerType.Detail, "id" | "name">,
) =>
  saved?.customer?.id === current.id && saved.customer.name !== current.name
    ? `ชื่อตอนสั่ง: ${saved.customer.name}`
    : null

const toFormItem = (item: OrderType.Item): OrderFormItem => {
  const saved = {
    id: item.id,
    quantity: item.quantity,
    maxQuantity: item.sale?.maxQuantity ?? null,
  }
  const common = {
    key: item.id,
    name: item.name,
    unitPrice: item.unitPrice,
    quantity: String(item.quantity),
  }
  if (item.type === "SET") {
    return {
      ...common,
      type: "SAVED_SET",
      canChange: item.sale?.canChange ?? false,
      setId: item.setId ?? "",
      components: item.components.map((component) => ({
        ...component,
        available: component.available ?? 0,
      })),
      saved,
    }
  }
  if (item.type === "SKU") {
    return {
      ...common,
      type: item.type,
      skuId: item.skuId ?? "",
      sku: item.skuCode ?? "",
      variantLabel: item.variantLabel,
      coverUrl: null,
      available: item.sale?.available ?? 0,
      refusal: null,
      saved,
    }
  }
  return {
    ...common,
    type: item.type,
    details: item.details ?? "",
    cakeMessage: item.cakeMessage ?? "",
    images: item.images.map(({ path }) => ({ path, url: null })),
    saved: { id: item.id },
  }
}

export const getEditValues = (order: OrderType.Detail): OrderFormValues => {
  const isWalkIn = !order.customer
  const { money } = order
  return {
    ...getInitialValues(order.customer?.id),
    customerType: isWalkIn ? "WALK_IN" : "CUSTOMER",
    walkInName: isWalkIn ? (order.customerName ?? "") : "",
    walkInPhone: isWalkIn ? (order.customerPhone ?? "") : "",
    channel: order.channel,
    allergyNote: order.allergyNote ?? "",
    items: order.items.map(toFormItem),
    instructions: order.instructions ?? "",
    ...getSavedDue(order),
    fulfillment: order.fulfillment,
    address: getSavedAddress(order),
    deliveryFee: order.fulfillment === "DELIVERY" ? money.deliveryFee : "",
    discount: toSatang(money.discount) > 0 ? money.discount : "",
    discountReason: money.discountReason ?? "",
  }
}

/** สูตรเดียวกับ API ซึ่งคำนวณใหม่ตอนบันทึกเสมอ */
export const getMoneyAfterEdit = (total: string, netReceived: string) => {
  const missing = toSatang(total) - toSatang(netReceived)
  const zero = BigInt(0)
  return {
    outstanding: satangToText(missing > zero ? missing : zero),
    amountToReturn: satangToText(missing < zero ? -missing : zero),
  }
}
