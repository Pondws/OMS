import { expect, it } from "vitest"

import { INVENTORY_SORTS } from "@/features/inventory/inventory.const"
import { defaultOrderFilters, normalizeOrderFilters } from "@/features/order/order.filters"
import { defaultPaymentFilters, normalizePaymentFilters } from "@/features/payment/payment.filters"
import { stop } from "@/features/schedule/schedule.fixtures"
import { parseSort } from "@/lib/list-sort"

import {
  getAttentionItems,
  getNextStops,
  getPaymentsPath,
  getStages,
  OUTSTANDING_PATH,
} from "./dashboard.display"

const orders = {
  all: 1,
  pending: 1,
  dueToday: 1,
  outstanding: 1,
  toReturn: 1,
  inProduction: 1,
  completed: 1,
  confirmed: 1,
  ready: 1,
  overdue: 1,
  outstandingAmount: "1.00",
  toReturnAmount: "1.00",
}

const queryOf = (href: string) =>
  Object.fromEntries(new URL(href, "http://localhost").searchParams) as Record<string, string>
const orderFilters = (href: string) =>
  normalizeOrderFilters({ ...defaultOrderFilters, ...queryOf(href) })
const paymentFilters = (href: string) =>
  normalizePaymentFilters({ ...defaultPaymentFilters, ...queryOf(href) })
const hrefOf = (id: string) =>
  getAttentionItems({ orders, payments: { pending: 1 }, stock: { low: 1, out: 0 } }).find(
    (item) => item.id === id,
  )!.href

it("หน้าปลายทางอ่านตัวกรองจากลิงก์แล้วได้ชุดที่นับ", () => {
  expect(orderFilters(hrefOf("pending"))).toEqual({ ...defaultOrderFilters, view: "pending" })
  expect(orderFilters(hrefOf("toReturn"))).toEqual({ ...defaultOrderFilters, view: "toReturn" })
  expect(orderFilters(OUTSTANDING_PATH)).toEqual({ ...defaultOrderFilters, view: "outstanding" })
  for (const { status, href } of getStages(orders)) {
    expect(orderFilters(href)).toEqual({ ...defaultOrderFilters, status })
  }
  expect(paymentFilters(hrefOf("slips"))).toEqual({ ...defaultPaymentFilters, view: "pending" })
  expect(paymentFilters(getPaymentsPath("2027-01-02"))).toEqual({
    ...defaultPaymentFilters,
    startDate: "2027-01-02",
    endDate: "2027-01-02",
  })
})

it("หน้าสต็อกเรียงที่เปิดขายก่อน แล้วสต็อกน้อยก่อน", () => {
  expect(parseSort(INVENTORY_SORTS, queryOf(hrefOf("stock")))).toEqual([
    { sortBy: "status", sortDir: "asc" },
    { sortBy: "stock", sortDir: "asc" },
  ])
})

it("นัดถัดไปมีไม่เกิน 5 นัด รวมนัดที่ถึงเวลาพอดี ไม่รวมที่เลยเวลาหรือสำเร็จแล้ว", () => {
  const now = Date.parse("2027-01-02T03:00:00Z")
  const at = (id: string, minutes: number) => ({
    ...stop,
    id,
    dueAt: new Date(now + minutes * 60_000).toISOString(),
  })
  const stops = [
    at("late", -1),
    at("now", 0),
    { ...at("done", 1), status: "COMPLETED" as const },
    ...[2, 3, 4, 5, 6].map((minutes) => at(`${minutes}`, minutes)),
  ]
  expect(getNextStops(stops, now).map(({ id }) => id)).toEqual(["now", "2", "3", "4", "5"])
})
