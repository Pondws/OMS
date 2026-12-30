import omit from "lodash/omit"

import { parseDay } from "@/lib/day"

import { FULFILLMENT_TEXT, ORDER_STATUS_TEXT, PAYMENT_STATUS_TEXT } from "./order.const"
import {
  ORDER_FULFILLMENTS,
  ORDER_PAYMENT_STATUSES,
  ORDER_STATUSES,
  ORDER_VIEWS,
} from "./order.response"
import type { OrderType } from "./order.types"

type Values = OrderType.Filters & { page: number; limit: number }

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
  inProduction: ["IN_PRODUCTION"],
  completed: ["COMPLETED"],
}

const paymentStatusesOf = (view: OrderType.View) =>
  ORDER_PAYMENT_STATUSES.filter((status) => view !== "outstanding" || status !== "PAID")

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

const oneOf = (options: { value: string }[], value: string) =>
  options.some((option) => option.value === value) ? value : ""

// ต้องตรงกับ thai-day.ts ของ API
const isDay = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  value >= "2000-01-01" &&
  value <= "2100-12-31" &&
  !!parseDay(value)

/**
 * ค่าใน URL แก้เองได้ และเปลี่ยนมุมมองแล้วตัวกรองเดิมอาจขัดกันจนไม่มีทางพบรายการ
 * จึงคืนเฉพาะค่าที่ API รับและเห็นได้ในช่องตัวกรอง
 */
export const normalizeOrderFilters = (values: Values): Values => {
  const { page, limit, search, startDate, endDate } = values
  const view = ORDER_VIEWS.find((item) => item === values.view) ?? "all"
  const hasRange = usesDateRange(view) && isDay(startDate) && isDay(endDate) && startDate <= endDate

  return {
    page,
    limit,
    view,
    search,
    status: oneOf(getStatusOptions(view), values.status),
    paymentStatus: oneOf(getPaymentStatusOptions(view), values.paymentStatus),
    fulfillment: oneOf(FULFILLMENT_OPTIONS, values.fulfillment),
    startDate: hasRange ? startDate : "",
    endDate: hasRange ? endDate : "",
  }
}
