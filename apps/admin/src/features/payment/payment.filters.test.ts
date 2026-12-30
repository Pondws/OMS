import { describe, expect, it } from "vitest"

import { parseListParams } from "@/lib/parse-list-params"

import {
  clearableFilters,
  defaultPaymentFilters,
  hasTypeFilters,
  normalizePaymentFilters,
} from "./payment.filters"

/** เหมือนที่ useListQuery อ่านจาก URL */
const fromUrl = (query: Record<string, unknown>) =>
  normalizePaymentFilters(parseListParams(defaultPaymentFilters, query))

describe("normalizePaymentFilters", () => {
  it("URL ว่างได้ค่าเริ่มต้น", () => {
    expect(fromUrl({})).toEqual(defaultPaymentFilters)
  })

  it("เก็บตัวกรองที่ใช้ได้ทั้งหมด", () => {
    const query = {
      page: 2,
      limit: 20,
      view: "all",
      kind: "REFUND",
      method: "TRANSFER",
      startDate: "2026-12-01",
      endDate: "2026-12-31",
    }
    expect(fromUrl(query)).toEqual(query)
  })

  it("ตัดค่าที่ API ไม่รู้จัก และตัวกรองที่หน้านี้ไม่มี", () => {
    expect(
      fromUrl({ view: "late", kind: "DEPOSIT", method: "CARD", status: "VOIDED", page: -1 }),
    ).toEqual(defaultPaymentFilters)
  })

  it("รอตรวจสลิปมีแต่เงินโอนที่รับ จึงตัดประเภทและวิธี แต่คงช่วงวัน", () => {
    const range = { startDate: "2026-12-01", endDate: "2026-12-31" }
    expect(fromUrl({ view: "pending", kind: "REFUND", method: "CASH", ...range })).toEqual({
      ...defaultPaymentFilters,
      view: "pending",
      ...range,
    })
    expect([hasTypeFilters("all"), hasTypeFilters("pending")]).toEqual([true, false])
  })

  it("ตัดช่วงวันที่ API ไม่รับ", () => {
    expect(fromUrl({ startDate: "2026-12-02", endDate: "2026-12-01" })).toEqual(
      defaultPaymentFilters,
    )
  })
})

it("ล้างตัวกรองแล้วแท็บคงเดิม", () => {
  expect(clearableFilters).not.toHaveProperty("view")
  expect(clearableFilters).toHaveProperty("kind", "")
})
