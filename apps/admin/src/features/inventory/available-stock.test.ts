import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import { AvailableStock } from "./available-stock"

const textOf = (stock: number, reserved: number) =>
  renderToStaticMarkup(createElement(AvailableStock, { stock, reserved })).replace(/<[^>]*>/g, "|")

it.each([
  ["ไม่มีใครจอง", 5, 0, "5"],
  ["จองบางส่วน", 1_500, 300, "1,200"],
  ["จองพอดี ไม่นับว่าขาด", 3, 3, "0"],
  ["จองเกินสต็อก บอกจำนวนที่ขาดแทนเลขติดลบ", 3, 5, "0|ขาด 2|"],
])("%s", (_label, stock, reserved, text) => {
  expect(textOf(stock, reserved)).toBe(text)
})
