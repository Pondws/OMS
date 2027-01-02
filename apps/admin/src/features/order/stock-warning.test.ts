import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import { setItem, skuItem } from "./order-form.fixtures"
import { getShortages } from "./order-form.items"
import type { OrderFormItem } from "./order-form.values"
import { StockWarning } from "./stock-warning"

const render = (item: OrderFormItem, items: OrderFormItem[]) =>
  renderToStaticMarkup(createElement(StockWarning, { item, shortages: getShortages(items) }))
    .replace(/<[^>]*>/g, "")
    .trim()

it("สินค้าเดี่ยวที่ไม่ได้ใช้ร่วมกับใคร ข้อความเหมือนเดิม", () => {
  const item = skuItem({ quantity: "5", available: 3 })
  expect(render(item, [item])).toBe("สต็อกหักยอดจองแล้วเหลือ 3 ขาดอีก 2 ชิ้น")
})

it("ใช้ร่วมกันหลายรายการ เตือนทุกรายการที่ใช้ พร้อมยอดรวม เซ็ตบอกด้วยว่าชิ้นไหน", () => {
  const set = setItem({ drink: { tea: 1 }, cookie: { butter: 6 } }, { quantity: "1" })
  const butter = skuItem({
    skuId: "butter",
    name: "เนย",
    variantLabel: null,
    quantity: "5",
    available: 10,
  })
  const other = skuItem({ key: "other", skuId: "other" })
  const items = [set, butter, other]
  const text = "ทุกรายการในออเดอร์ใช้รวม 11 ชิ้น สต็อกหักยอดจองแล้วเหลือ 10 ขาดอีก 1 ชิ้น"
  expect(render(butter, items)).toBe(text)
  expect(render(set, items)).toBe(`เนย: ${text}`)
  expect(render(other, items)).toBe("")
})
