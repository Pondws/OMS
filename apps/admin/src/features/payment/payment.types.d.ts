import type {
  OrderMoneyResponse,
  PAYMENT_KINDS,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  PaymentResponse,
  PaymentSummaryResponse,
} from "./payment.response"

export namespace PaymentType {
  export type Kind = (typeof PAYMENT_KINDS)[number]
  export type Method = (typeof PAYMENT_METHODS)[number]
  export type Status = (typeof PAYMENT_STATUSES)[number]

  export type Summary = PaymentSummaryResponse
  export type Payment = PaymentResponse
  export type OrderMoney = OrderMoneyResponse

  /** เงินที่รับ ใช้ทั้งในออเดอร์เดิมและพร้อมการสร้างออเดอร์ */
  export type ReceiptBody =
    | { method: "CASH"; amount: string; reason?: string }
    | { method: "TRANSFER"; amount: string; reason?: string; slipPath: string }

  type RequestFields = { requestId: string; orderId: string }

  export type ReceiveBody = RequestFields & ReceiptBody
  export type RefundBody = RequestFields & { method: Method; amount: string; reason: string }
}
