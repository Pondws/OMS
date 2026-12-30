import type { Feature } from "@/lib/permissions"

import type { PaymentType } from "./payment.types"

export const PAYMENT_FEATURE: Feature = "payment"

/** ต้องตรงกับ payment.schema.ts ของ API */
export const MAX_REASON_LENGTH = 200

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
