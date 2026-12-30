import omit from "lodash/omit"

import { validDayRange } from "@/lib/day"
import { oneOf } from "@/lib/list-filters"

import { KIND_TEXT, METHOD_TEXT } from "./payment.const"
import { PAYMENT_KINDS, PAYMENT_METHODS, PAYMENT_VIEWS } from "./payment.response"
import type { PaymentType } from "./payment.types"

type Values = PaymentType.Filters & { page: number; limit: number }

export const defaultPaymentFilters: Values = {
  page: 1,
  limit: 10,
  view: "all",
  kind: "",
  method: "",
  startDate: "",
  endDate: "",
}

/** ไม่มีแท็บ เพราะล้างตัวกรองแล้วต้องอยู่แท็บเดิม */
export const clearableFilters = omit(defaultPaymentFilters, "view")

export const KIND_OPTIONS = [
  { label: "ทุกประเภท", value: "" },
  ...PAYMENT_KINDS.map((value) => ({ label: KIND_TEXT[value], value })),
]

export const METHOD_OPTIONS = [
  { label: "ทุกวิธี", value: "" },
  ...PAYMENT_METHODS.map((value) => ({ label: METHOD_TEXT[value], value })),
]

/** รายการที่รอตรวจเป็นการรับเงินโอนเท่านั้น จึงไม่มีตัวกรองประเภทและวิธี */
export const hasTypeFilters = (view: PaymentType.View) => view !== "pending"

/** ค่าใน URL แก้เองได้ จึงคืนเฉพาะค่าที่ API รับและเห็นได้ในช่องตัวกรอง */
export const normalizePaymentFilters = (values: Values): Values => {
  const { page, limit } = values
  const view = PAYMENT_VIEWS.find((item) => item === values.view) ?? "all"

  return {
    page,
    limit,
    view,
    kind: hasTypeFilters(view) ? oneOf(KIND_OPTIONS, values.kind) : "",
    method: hasTypeFilters(view) ? oneOf(METHOD_OPTIONS, values.method) : "",
    ...validDayRange(values),
  }
}
