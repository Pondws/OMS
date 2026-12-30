import type { ReceiptLimits, ReceiptValues } from "@/features/payment"
import { satangToText, toSatang } from "@/lib/satang"

import { getOrderSummary } from "./order-form.summary"
import type { OrderFormValues } from "./order-form.values"

const DEPOSIT_FROM = toSatang("500")

/** สูตรเดียวกับ `depositRequiredOf` ของ API ซึ่งตรวจอีกครั้งตอนบันทึก */
export const getDepositRequired = (total: string) => {
  const satang = toSatang(total)
  // บวก 1 ก่อนหาร เพื่อปัดครึ่งสตางค์ขึ้น
  return satangToText(satang >= DEPOSIT_FROM ? (satang + BigInt(1)) / BigInt(2) : BigInt(0))
}

export type FormReceipt = { receipt: ReceiptValues; limits: ReceiptLimits }

/** เงินที่จะรับพร้อมออเดอร์ null = ไม่รับตอนนี้ หรือยังไม่มียอดรวมที่ใช้ได้ */
export const getFormReceipt = (
  values: OrderFormValues,
  canReceiveLess: boolean,
): FormReceipt | null => {
  const { total } = getOrderSummary(values)
  const { paymentChoice, paymentMethod, depositAmount, paymentSlip, paymentReason } = values
  if (total === null || !paymentChoice || paymentChoice === "NONE") return null

  const deposit = getDepositRequired(total)
  const minimum = toSatang(deposit) > BigInt(0) ? deposit : ""
  return {
    receipt: {
      method: paymentMethod,
      amount: paymentChoice === "FULL" ? total : (depositAmount ?? minimum),
      slip: paymentSlip,
      reason: paymentReason,
    },
    limits: { receivable: total, depositShortfall: deposit, canReceiveLess },
  }
}

/** ช่องของ `ReceiptValues` ที่เก็บในชื่ออื่นของฟอร์มออเดอร์ */
export const RECEIPT_FIELDS = {
  method: "paymentMethod",
  amount: "depositAmount",
  slip: "paymentSlip",
  reason: "paymentReason",
} as const satisfies Record<keyof ReceiptValues, keyof OrderFormValues>
