import { describe, expect, it } from "vitest"

import { clearedFilters, hasActiveFilters } from "./list-filters"

const defaults = { page: 1, limit: 10, dateType: "createdAt", startDate: "", endDate: "" }

describe("hasActiveFilters", () => {
  it("ไม่นับเลขหน้า จำนวนแถว และชนิดวันที่ เพราะไม่ได้ซ่อนรายการ", () => {
    expect(
      hasActiveFilters(defaults, { ...defaults, page: 3, limit: 50, dateType: "updatedAt" }),
    ).toBe(false)
  })

  it("นับเมื่อเลือกช่วงวันที่", () => {
    expect(hasActiveFilters(defaults, { ...defaults, startDate: "2026-01-01" })).toBe(true)
  })

  it("ไม่นับค่าใน URL ที่หน้านี้ไม่รู้จัก", () => {
    expect(hasActiveFilters(defaults, { ...defaults, utm: "x" })).toBe(false)
  })
})

describe("clearedFilters", () => {
  it("คืนเฉพาะตัวกรองเป็นค่าเริ่มต้น และคงจำนวนแถวกับชนิดวันที่", () => {
    expect(clearedFilters(defaults)).toEqual({ startDate: "", endDate: "" })
  })
})
