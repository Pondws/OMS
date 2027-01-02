import { defineModule } from "@/lib/define-module"
import { MODULE_PAGES } from "@/lib/module-pages"
import { ORDER_KEY } from "@/lib/order-query-key"
import { getOrderPath } from "@/lib/order-ref"

import type { OrderType } from "./order.types"

export const ORDER = defineModule(MODULE_PAGES.order.name, {
  key: ORDER_KEY,
  path: MODULE_PAGES.order.path,
  feature: MODULE_PAGES.order.feature,
})

// ต้องตรงกับ order.schema.ts ของ API
export const MAX_SEARCH_LENGTH = 200
export const MAX_NOTE_LENGTH = 1000
export const MAX_ITEMS = 50
/** SKU ที่ไม่ซ้ำกันทั้งออเดอร์ รวมของที่เลือกในเซ็ต */
export const MAX_ORDER_SKUS = 50
export const MAX_QUANTITY = 10_000
export const MAX_REFERENCE_IMAGES = 10

/** ใต้ช่องที่ขึ้นในใบงาน ซึ่งถูกพิมพ์และวางทิ้งไว้ได้ */
export const KITCHEN_HINT = "ครัวเห็นข้อความนี้ ไม่ต้องใส่เบอร์หรือที่อยู่"

export const getCreateOrderPath = (customerId: string) =>
  `${ORDER.path.create}?customerId=${customerId}`

export const getEditOrderPath = (id: string) => `${getOrderPath(id)}/edit`

export const ORDER_STATUS_TEXT: Record<OrderType.Status, string> = {
  PENDING: "รอยืนยัน",
  CONFIRMED: "ยืนยันแล้ว",
  IN_PRODUCTION: "กำลังผลิต",
  READY: "พร้อมส่งหรือรับ",
  COMPLETED: "สำเร็จ",
  CANCELLED: "ยกเลิก",
}

export const PAYMENT_STATUS_TEXT: Record<OrderType.PaymentStatus, string> = {
  UNPAID: "ยังไม่ชำระ",
  PARTIAL: "ชำระบางส่วน",
  PAID: "ชำระแล้ว",
  REFUNDED: "คืนเงินแล้ว",
}

export const FULFILLMENT_TEXT: Record<OrderType.Fulfillment, string> = {
  PICKUP: "รับที่ร้าน",
  DELIVERY: "จัดส่ง",
}

export const CHANNEL_TEXT: Record<OrderType.Detail["channel"], string> = {
  STORE: "หน้าร้าน",
  PHONE: "โทรศัพท์",
  LINE: "LINE",
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  OTHER: "ช่องทางอื่น",
}

export const ACTIVITY_TEXT: Record<OrderType.Activity["type"], string> = {
  CREATED: "สร้างออเดอร์",
  NOTE: "บันทึกภายใน",
  STATUS_CHANGED: "เปลี่ยนสถานะ",
  EDITED: "แก้ไขออเดอร์",
  STOCK_SKIPPED: "ไม่ได้ตัดหรือคืนสต็อก เพราะสินค้าถูกลบไปแล้ว",
  PAYMENT_RECEIVED: "บันทึกรับเงิน",
  PAYMENT_CONFIRMED: "ยืนยันเงินโอน",
  PAYMENT_REJECTED: "สลิปไม่ผ่าน",
  PAYMENT_REFUNDED: "คืนเงิน",
  PAYMENT_VOIDED: "ยกเลิกรายการเงิน",
}

export const VIEW_TEXT: Record<OrderType.View, string> = {
  all: "ทั้งหมด",
  pending: "รอยืนยัน",
  dueToday: "ต้องส่งวันนี้",
  outstanding: "ค้างชำระ",
  toReturn: "ต้องคืนเงิน",
  inProduction: "กำลังผลิต",
  completed: "เสร็จแล้ว",
}

export const ORDER_SORTS = [
  "number",
  "customerName",
  "dueAt",
  "total",
  "paymentStatus",
  "status",
  "fulfillment",
] as const
