import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { seeFirstLoad } from "./stock-change"
import { StockChangeNotice } from "./stock-change-notice"

describe("seeFirstLoad", () => {
  const cached = { stock: 11, isLoaded: false }

  it("ยอดใน cache ที่เก่าตั้งแต่ก่อนเปิดแผง ไม่นับว่าเปลี่ยนระหว่างเปิด", () => {
    expect(seeFirstLoad(cached, 16, { isLoaded: false, hasTyped: false })).toBe(cached)
    expect(seeFirstLoad(cached, 16, { isLoaded: true, hasTyped: false })).toEqual({
      stock: 16,
      isLoaded: true,
    })
  })

  it("กรอกไปแล้วก่อนโหลดเสร็จ ต้องบอกว่ายอดเปลี่ยน", () => {
    expect(seeFirstLoad(cached, 16, { isLoaded: true, hasTyped: true })).toEqual({
      stock: 11,
      isLoaded: true,
    })
  })

  it("โหลดครั้งต่อไปยังจำยอดที่เห็นตอนเปิด", () => {
    const seen = { stock: 11, isLoaded: true }
    expect(seeFirstLoad(seen, 16, { isLoaded: true, hasTyped: false })).toBe(seen)
  })
})

describe("StockChangeNotice", () => {
  const textOf = (from: number, to: number, mayBeOwnSave = false) =>
    renderToStaticMarkup(createElement(StockChangeNotice, { from, to, mayBeOwnSave }))

  it("ยอดเท่าเดิมไม่มีข้อความ แต่ยังมีที่ให้โปรแกรมอ่านหน้าจอรอฟัง", () => {
    expect(textOf(11, 11)).toBe('<div role="status"></div>')
  })

  it("ยอดเปลี่ยนบอกทั้งยอดเดิมและยอดใหม่", () => {
    expect(textOf(11, 16)).toContain("สต็อกเปลี่ยนจาก 11 เป็น 16 ชิ้น")
    expect(textOf(11, 16)).not.toContain("ของคุณ")
  })

  it("บันทึกครั้งก่อนไม่รู้ผล บอกว่าอาจเป็นของผู้ใช้เอง", () => {
    expect(textOf(11, 13, true)).toContain("อาจเป็นการบันทึกครั้งก่อนของคุณ")
  })
})
