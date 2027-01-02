import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import { stop } from "./schedule.fixtures"
import { StopCard } from "./stop-card"

const render = (outstanding: string) =>
  renderToStaticMarkup(createElement(StopCard, { stop: { ...stop, outstanding } }))

it("ยอดค้างเป็น 0 ได้ทั้งเพราะชำระครบและคืนเงินหมดแล้ว จึงบอกแค่ว่าไม่ต้องเก็บเงิน", () => {
  const html = render("0.00")
  expect(html).toContain("ไม่มียอดต้องเก็บ")
  expect(html).not.toContain("ชำระครบแล้ว")
})

it("มียอดค้าง บอกยอดที่ต้องเก็บ", () => {
  const html = render("600.00")
  expect(html).toContain("ต้องเก็บ ฿600")
  expect(html).not.toContain("ไม่มียอดต้องเก็บ")
})
