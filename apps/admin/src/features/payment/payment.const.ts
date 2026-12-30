import { MODULE_PAGES } from "@/lib/module-pages"
import { ORDER_KEY } from "@/lib/order-query-key"
import type { Feature } from "@/lib/permissions"

import type { PaymentType } from "./payment.types"

export const PAYMENT_FEATURE: Feature = "payment"

/** อยู่ใต้ key ของออเดอร์ เพราะแถวมีชื่อลูกค้าและเลขออเดอร์ แก้ออเดอร์หรือลบลูกค้าแล้วรายการเงินต้องเปลี่ยนตาม */
const KEY = [ORDER_KEY, "payment"] as const

export const PAYMENT = {
  name: MODULE_PAGES.payment.name,
  queryKey: {
    all: KEY,
    lists: [...KEY, "list"] as const,
    list: (params: object) => [...KEY, "list", params] as const,
    slipCheck: (id: string) => [...KEY, "slip-check", id] as const,
  },
}

/** ต้องตรงกับ payment.schema.ts ของ API */
export const MAX_REASON_LENGTH = 200

export const VIEW_TEXT: Record<PaymentType.View, string> = {
  all: "ทั้งหมด",
  pending: "รอตรวจสลิป",
}

export const KIND_TEXT: Record<PaymentType.Kind, string> = {
  RECEIPT: "รับเงิน",
  REFUND: "คืนเงิน",
}

export const METHOD_TEXT: Record<PaymentType.Method, string> = {
  CASH: "เงินสด",
  TRANSFER: "โอนเงิน",
}

export const PAYMENT_STATUS_TEXT: Record<PaymentType.Status, string> = {
  PENDING: "รอตรวจสลิป",
  CONFIRMED: "ยืนยันแล้ว",
  REJECTED: "สลิปไม่ผ่าน",
  VOIDED: "ยกเลิกรายการ",
}

export const REASON_HINT = "เก็บไว้แม้ลบข้อมูลลูกค้าแล้ว ไม่ต้องใส่ชื่อ เบอร์ หรือเลขบัญชี"

export const RESEND_REFUSED_TEXT =
  "ครั้งก่อนอาจบันทึกไปแล้ว ดูในรายการเงินก่อน ถ้าไม่มีรายการนี้และส่งซ้ำไม่ได้อีก ให้โหลดหน้าใหม่แล้วบันทึกใหม่"

/** ต้องตรงกับ sortBy ของ API และ id ของคอลัมน์ */
export const PAYMENT_SORTS = [
  "createdAt",
  "orderNumber",
  "customerName",
  "kind",
  "method",
  "amount",
  "status",
] as const
