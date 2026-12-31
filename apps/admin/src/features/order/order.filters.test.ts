import { describe, expect, it } from "vitest"

import { parseListParams } from "@/lib/parse-list-params"

import {
  clearableFilters,
  defaultOrderFilters,
  getPaymentStatusOptions,
  getStatusOptions,
  normalizeOrderFilters,
  toCustomerOrderParams,
  usesDateRange,
} from "./order.filters"
import type { OrderType } from "./order.types"

/** เหมือนที่ useListQuery อ่านจาก URL */
const fromUrl = (query: Record<string, unknown>) =>
  normalizeOrderFilters(parseListParams(defaultOrderFilters, query))

describe("normalizeOrderFilters", () => {
  it("URL ว่างได้ค่าเริ่มต้น", () => {
    expect(fromUrl({})).toEqual(defaultOrderFilters)
  })

  it("เก็บตัวกรองที่ใช้ได้ทั้งหมด", () => {
    const query = {
      page: 2,
      limit: 20,
      view: "outstanding",
      search: "สมใจ",
      status: "READY",
      paymentStatus: "PARTIAL",
      fulfillment: "DELIVERY",
      startDate: "2026-12-01",
      endDate: "2026-12-31",
    }
    expect(fromUrl(query)).toEqual(query)
  })

  it("ตัดค่าที่ API ไม่รู้จัก และตัวกรองที่หน้านี้ไม่แสดง", () => {
    expect(
      fromUrl({
        view: "late",
        status: "DONE",
        paymentStatus: "x",
        fulfillment: "MAIL",
        customerId: "c",
      }),
    ).toEqual(defaultOrderFilters)
  })

  it.each([
    ["pending", { status: "COMPLETED" }],
    ["pending", { status: "PENDING" }],
    ["completed", { status: "CANCELLED" }],
    ["dueToday", { status: "COMPLETED" }],
    ["dueToday", { startDate: "2026-12-01", endDate: "2026-12-31" }],
    ["outstanding", { status: "CANCELLED" }],
    ["outstanding", { paymentStatus: "PAID" }],
    ["toReturn", { paymentStatus: "UNPAID" }],
    ["toReturn", { paymentStatus: "REFUNDED" }],
  ])("มุมมอง %s ตัดตัวกรองที่ซ้ำหรือขัดกัน %o", (view, filters) => {
    expect(fromUrl({ view, ...filters })).toEqual({ ...defaultOrderFilters, view })
  })

  it.each([
    { startDate: "2026-12-01" },
    { endDate: "2026-12-01" },
    { startDate: "2026-12-02", endDate: "2026-12-01" },
    { startDate: "2026-2-1", endDate: "2026-12-01" },
    { startDate: "2026-02-30", endDate: "2026-12-01" },
    { startDate: "1999-12-31", endDate: "2026-12-01" },
    { startDate: "2026-12-01", endDate: "2101-01-01" },
  ])("ช่วงวัน %o ที่ API ไม่รับ ไม่ถูกส่ง", (range) => {
    expect(fromUrl(range)).toEqual(defaultOrderFilters)
  })
})

it("ล้างตัวกรองแล้วมุมมองคงเดิม", () => {
  expect(clearableFilters).not.toHaveProperty("view")
  expect(clearableFilters).toHaveProperty("status", "")
})

describe("ตัวเลือกของแต่ละมุมมอง", () => {
  const valuesOf = (options: { value: string }[]) => options.map(({ value }) => value)

  it("มุมมองที่กำหนดสถานะไว้แล้วไม่มีตัวกรองสถานะ", () => {
    expect(getStatusOptions("pending")).toEqual([])
    expect(getStatusOptions("inProduction")).toEqual([])
    expect(getStatusOptions("completed")).toEqual([])
  })

  it("มุมมองอื่นมีเฉพาะสถานะที่พบได้", () => {
    expect(valuesOf(getStatusOptions("all"))).toHaveLength(7)
    expect(valuesOf(getStatusOptions("dueToday"))).toEqual([
      "",
      "PENDING",
      "CONFIRMED",
      "IN_PRODUCTION",
      "READY",
    ])
    expect(valuesOf(getPaymentStatusOptions("outstanding"))).toEqual([
      "",
      "UNPAID",
      "PARTIAL",
      "REFUNDED",
    ])
    expect(valuesOf(getStatusOptions("toReturn"))).toHaveLength(7)
    expect(valuesOf(getPaymentStatusOptions("toReturn"))).toEqual(["", "PARTIAL", "PAID"])
  })

  it("ต้องส่งวันนี้ไม่มีช่วงวัน", () => {
    expect(usesDateRange("dueToday")).toBe(false)
    expect(usesDateRange("all")).toBe(true)
  })
})

describe("toCustomerOrderParams", () => {
  const paging = { page: 2, limit: 20 }

  it("ใช้เลขหน้า จำนวนแถว และการเรียงจาก URL", () => {
    const sort: OrderType.ListParams["sort"] = [
      { sortBy: "status", sortDir: "desc" },
      { sortBy: "total", sortDir: "asc" },
    ]
    expect(toCustomerOrderParams("c", { ...paging, sort })).toEqual({
      customerId: "c",
      ...paging,
      sort,
    })
  })

  it("ไม่ได้เลือกการเรียง ให้วันรับล่าสุดขึ้นก่อน", () => {
    for (const params of [paging, { ...paging, sort: [] }]) {
      expect(toCustomerOrderParams("c", params)).toEqual({
        customerId: "c",
        ...paging,
        sort: [{ sortBy: "dueAt", sortDir: "desc" }],
      })
    }
  })

  it("ไม่ส่งแท็บและค่าอื่นใน URL และเปลี่ยนลูกค้าผ่าน URL ไม่ได้", () => {
    const url = { ...paging, tab: "orders", status: "READY", customerId: "other" }
    expect(toCustomerOrderParams("c", url)).toEqual(toCustomerOrderParams("c", paging))
  })
})
