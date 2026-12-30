import omit from "lodash/omit"

import { validDayRange } from "@/lib/day"
import { oneOf } from "@/lib/list-filters"

import { FULFILLMENT_TEXT, ORDER_STATUS_TEXT, PAYMENT_STATUS_TEXT } from "./order.const"
import {
  ORDER_FULFILLMENTS,
  ORDER_PAYMENT_STATUSES,
  ORDER_STATUSES,
  ORDER_VIEWS,
} from "./order.response"
import type { OrderType } from "./order.types"

type Values = OrderType.Filters & { page: number; limit: number }

/** ต่างจากหน้าออเดอร์ที่ให้งานใกล้ถึงวันรับขึ้นก่อน */
const CUSTOMER_ORDERS_SORT = { sortBy: "dueAt", sortDir: "desc" } as const

/** URL ของหน้าลูกค้ามีค่าอื่นด้วย เช่น แท็บ จึงเลือกเฉพาะค่าที่ประวัติออเดอร์ใช้ */
export const toCustomerOrderParams = (
  customerId: string,
  { page, limit, sortBy, sortDir }: OrderType.ListParams,
): OrderType.ListParams => ({
  customerId,
  page,
  limit,
  ...(sortBy && sortDir ? { sortBy, sortDir } : CUSTOMER_ORDERS_SORT),
})

export const defaultOrderFilters: Values = {
  page: 1,
  limit: 10,
  view: "all",
  search: "",
  status: "",
  paymentStatus: "",
  fulfillment: "",
  startDate: "",
  endDate: "",
}

/** ไม่มีมุมมอง เพราะล้างตัวกรองแล้วต้องอยู่มุมมองเดิม */
export const clearableFilters = omit(defaultOrderFilters, "view")

const OPEN_STATUSES = ["PENDING", "CONFIRMED", "IN_PRODUCTION", "READY"] as const

/** สถานะที่พบได้ในแต่ละมุมมอง ต้องตรงกับ viewConditions ของ API */
const VIEW_STATUSES: Record<OrderType.View, readonly OrderType.Status[]> = {
  all: ORDER_STATUSES,
  pending: ["PENDING"],
  dueToday: OPEN_STATUSES,
  outstanding: [...OPEN_STATUSES, "COMPLETED"],
  toReturn: ORDER_STATUSES,
  inProduction: ["IN_PRODUCTION"],
  completed: ["COMPLETED"],
}

/** สถานะเงินที่พบได้ มุมมองที่ไม่ระบุพบได้ทุกสถานะ */
const VIEW_PAYMENT_STATUSES: Partial<Record<OrderType.View, readonly OrderType.PaymentStatus[]>> = {
  outstanding: ["UNPAID", "PARTIAL", "REFUNDED"],
  toReturn: ["PARTIAL", "PAID"],
}

const paymentStatusesOf = (view: OrderType.View) =>
  VIEW_PAYMENT_STATUSES[view] ?? ORDER_PAYMENT_STATUSES

/** มุมมองที่กำหนดวันไว้แล้วเลือกช่วงวันเพิ่มไม่ได้ */
export const usesDateRange = (view: OrderType.View) => view !== "dueToday"

/** ว่างเมื่อมุมมองกำหนดสถานะไว้แล้ว */
export const getStatusOptions = (view: OrderType.View) => {
  const statuses = VIEW_STATUSES[view]
  if (statuses.length === 1) return []
  return [
    { label: "ทุกสถานะ", value: "" },
    ...statuses.map((value) => ({ label: ORDER_STATUS_TEXT[value], value })),
  ]
}

export const getPaymentStatusOptions = (view: OrderType.View) => [
  { label: "ทุกสถานะเงิน", value: "" },
  ...paymentStatusesOf(view).map((value) => ({ label: PAYMENT_STATUS_TEXT[value], value })),
]

export const FULFILLMENT_OPTIONS = [
  { label: "ทุกวิธีรับ", value: "" },
  ...ORDER_FULFILLMENTS.map((value) => ({ label: FULFILLMENT_TEXT[value], value })),
]

/**
 * ค่าใน URL แก้เองได้ และเปลี่ยนมุมมองแล้วตัวกรองเดิมอาจขัดกันจนไม่มีทางพบรายการ
 * จึงคืนเฉพาะค่าที่ API รับและเห็นได้ในช่องตัวกรอง
 */
export const normalizeOrderFilters = (values: Values): Values => {
  const { page, limit, search, startDate, endDate } = values
  const view = ORDER_VIEWS.find((item) => item === values.view) ?? "all"

  return {
    page,
    limit,
    view,
    search,
    status: oneOf(getStatusOptions(view), values.status),
    paymentStatus: oneOf(getPaymentStatusOptions(view), values.paymentStatus),
    fulfillment: oneOf(FULFILLMENT_OPTIONS, values.fulfillment),
    ...validDayRange(usesDateRange(view) ? { startDate, endDate } : { startDate: "", endDate: "" }),
  }
}
