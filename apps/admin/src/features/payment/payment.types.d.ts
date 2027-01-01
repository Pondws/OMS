import type { SortParams } from "@/lib/list-sort"

import type { PAYMENT_SORTS } from "./payment.const"
import type {
  OrderMoneyResponse,
  PAYMENT_KINDS,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  PAYMENT_VIEWS,
  PaymentCountsResponse,
  PaymentListItemResponse,
  PaymentResponse,
  PaymentSummaryResponse,
  SlipCheckResponse,
} from "./payment.response"

export namespace PaymentType {
  export type Kind = (typeof PAYMENT_KINDS)[number]
  export type Method = (typeof PAYMENT_METHODS)[number]
  export type Status = (typeof PAYMENT_STATUSES)[number]

  export type View = (typeof PAYMENT_VIEWS)[number]

  export type Counts = PaymentCountsResponse
  export type Summary = PaymentSummaryResponse
  export type Payment = PaymentResponse
  export type OrderMoney = OrderMoneyResponse
  export type ListItem = PaymentListItemResponse
  export type SlipCheck = SlipCheckResponse

  /** ค่าว่าง = ไม่กรอง */
  export type Filters = {
    view: View
    kind: string
    method: string
    startDate: string
    endDate: string
  }

  export interface ListParams extends Partial<Filters>, SortParams<(typeof PAYMENT_SORTS)[number]> {
    page?: number
    limit?: number
  }

  /** เงินที่รับ ใช้ทั้งในออเดอร์เดิมและพร้อมการสร้างออเดอร์ */
  export type ReceiptBody =
    | { method: "CASH"; amount: string; reason?: string }
    | { method: "TRANSFER"; amount: string; reason?: string; slipPath: string }

  type RequestFields = { requestId: string; orderId: string }

  export type ReceiveBody = RequestFields & ReceiptBody
  export type RefundBody = RequestFields & { method: Method; amount: string; reason: string }
}
