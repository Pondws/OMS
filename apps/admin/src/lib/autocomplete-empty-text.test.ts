import { describe, expect, it } from "vitest"

import { getAutocompleteEmptyText } from "./autocomplete-empty-text"

const state = { isLoading: false, isError: false, emptyText: "ไม่พบรายการที่ค้นหา" }

describe("getAutocompleteEmptyText", () => {
  it("ไม่มีรายการจริง ใช้ข้อความว่าง", () => {
    expect(getAutocompleteEmptyText(state)).toBe("ไม่พบรายการที่ค้นหา")
  })

  it("โหลดไม่สำเร็จ ต้องไม่บอกว่าไม่พบรายการ", () => {
    expect(getAutocompleteEmptyText({ ...state, isError: true })).toBe("โหลดรายการไม่สำเร็จ")
  })

  it("กำลังลองใหม่หลังโหลดไม่สำเร็จ บอกว่ากำลังค้นหา", () => {
    expect(getAutocompleteEmptyText({ ...state, isLoading: true, isError: true })).toBe(
      "กำลังค้นหา...",
    )
  })

  it("พิมพ์ยังไม่ครบ บอกให้พิมพ์ต่อ แม้ผลของคำก่อนหน้ายังโหลดอยู่", () => {
    expect(getAutocompleteEmptyText({ ...state, isLoading: true, minSearchLength: 2 })).toBe(
      "พิมพ์อย่างน้อย 2 ตัวอักษรเพื่อค้นหา",
    )
  })
})
