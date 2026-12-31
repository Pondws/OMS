import { expect, it } from "vitest"

import { getPageCss, getPageHeight } from "./production.print"

const PX_PER_MM = 96 / 25.4

it("แปลง px เป็น มม. แล้วปัดขึ้นพร้อมเผื่อ เนื้อหาจึงไม่ล้นไปหน้าที่สอง", () => {
  expect(getPageHeight(150 * PX_PER_MM)).toBe(152)
  expect(getPageHeight(150.01 * PX_PER_MM)).toBe(153)
  expect(getPageHeight(960)).toBe(256)
})

it("ใบสั้นยังยาวกว่ากว้าง ไม่งั้นเบราว์เซอร์จะพิมพ์เป็นแนวนอน", () => {
  expect(getPageHeight(100)).toBe(81)
})

it("กระดาษกว้าง 80 มม. ไม่มีขอบ", () => {
  expect(getPageCss(960)).toBe("@page { size: 80mm 256mm; margin: 0 }")
})
