import { describe, expect, it } from "vitest"

import {
  getActivePresets,
  getPresetRange,
  isRangeTooLong,
  parseReportRange,
  toRangeQuery,
} from "./report.range"

const TODAY = "2027-01-05"
const DEFAULT = { startDate: "2026-12-07", endDate: TODAY }

describe("parseReportRange", () => {
  it("ใช้ช่วงใน URL ที่ API รับ", () => {
    const range = { startDate: "2026-01-05", endDate: TODAY }
    expect(parseReportRange(range, TODAY)).toEqual(range)
  })

  it.each([
    ["ไม่มีช่วง", {}],
    ["มีวันเดียว", { startDate: "2026-12-01" }],
    ["กลับด้าน", { startDate: "2026-12-02", endDate: "2026-12-01" }],
    ["ไม่ใช่วันที่", { startDate: "abc", endDate: "2026-12-01" }],
    ["367 วัน", { startDate: "2026-01-04", endDate: TODAY }],
  ])("%s ใช้ 30 วันล่าสุดรวมวันนี้", (_name, query) => {
    expect(parseReportRange(query, TODAY)).toEqual(DEFAULT)
  })
})

it("นับวันแรกและวันสุดท้ายด้วย ได้ไม่เกิน 366 วัน", () => {
  expect(isRangeTooLong({ startDate: "2025-01-01", endDate: "2026-01-01" })).toBe(false)
  expect(isRangeTooLong({ startDate: "2025-01-01", endDate: "2026-01-02" })).toBe(true)
})

it("ตัวเลือกทุกแบบจบที่วันนี้", () => {
  expect(getPresetRange("today", TODAY)).toEqual({ startDate: TODAY, endDate: TODAY })
  expect(getPresetRange("week", TODAY)).toEqual({ startDate: "2026-12-30", endDate: TODAY })
  expect(getPresetRange("days30", TODAY)).toEqual(DEFAULT)
  expect(getPresetRange("month", TODAY)).toEqual({ startDate: "2027-01-01", endDate: TODAY })
})

it("บอกตัวเลือกที่ตรงกับช่วงที่เลือก", () => {
  expect(getActivePresets(DEFAULT, TODAY)).toEqual(["days30"])
  expect(getActivePresets({ startDate: "2026-12-01", endDate: "2026-12-05" }, TODAY)).toEqual([])
})

it("ค่าเริ่มต้นไม่อยู่ใน URL หน้าที่เปิดข้ามคืนจึงเลื่อนไปวันใหม่เอง", () => {
  expect(toRangeQuery(DEFAULT, TODAY)).toEqual({ startDate: undefined, endDate: undefined })
  const range = { startDate: TODAY, endDate: TODAY }
  expect(toRangeQuery(range, TODAY)).toEqual(range)
})
