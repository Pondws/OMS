import { describe, expect, it } from "vitest"

import { parseListParams } from "./parse-list-params"

const defaults = { page: 1, limit: 10, dateType: "createdAt", startDate: "" }

describe("parseListParams", () => {
  it("ใช้ค่าเริ่มต้นเมื่อ URL ไม่มีค่า", () => {
    expect(parseListParams(defaults, {})).toEqual(defaults)
  })

  it("ใช้ค่าจาก URL แทนค่าเริ่มต้น และแปลงเลขหน้าเป็นตัวเลข", () => {
    expect(parseListParams(defaults, { page: "3", limit: "20", startDate: "2026-01-01" })).toEqual({
      page: 3,
      limit: 20,
      dateType: "createdAt",
      startDate: "2026-01-01",
    })
  })

  it("กลับไปใช้ค่าเริ่มต้นเมื่อ page หรือ limit ไม่ใช่ตัวเลข", () => {
    expect(parseListParams(defaults, { page: "abc", limit: "" })).toEqual(defaults)
  })
})

describe("page และ limit ที่ API ไม่รับ", () => {
  it.each(["0", "-1", "1.5", "1000001", "Infinity"])("page=%s ใช้ค่าเริ่มต้น", (page) => {
    expect(parseListParams(defaults, { page }).page).toBe(1)
  })

  it.each(["0", "-1", "1.5", "101"])("limit=%s ใช้ค่าเริ่มต้น", (limit) => {
    expect(parseListParams(defaults, { limit }).limit).toBe(10)
  })

  it("limit=100 ใช้ได้", () => {
    expect(parseListParams(defaults, { limit: "100" }).limit).toBe(100)
  })
})
