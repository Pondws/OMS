import type { PaymentsResponse, SalesResponse } from "./report.response"

export namespace ReportType {
  /** YYYY-MM-DD ตามเวลาไทย */
  export type Range = { startDate: string; endDate: string }

  export type Sales = SalesResponse
  export type SalesFigures = Sales["current"]
  export type PreviousRange = Sales["previousRange"]
  export type Series = Sales["series"]
  export type Point = Series["points"][number]

  export type Payments = PaymentsResponse
  export type PaymentAmounts = Payments["current"]
}
