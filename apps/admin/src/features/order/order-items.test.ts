import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import { OrderItems } from "./order-items"
import type { OrderType } from "./order.types"

const stock = { skuId: "sku-1", available: null }
const item: OrderType.Item = {
  id: "item-1",
  type: "SET",
  skuId: null,
  setId: "set-1",
  name: "เซ็ตปีใหม่",
  variantLabel: null,
  skuCode: null,
  details: null,
  cakeMessage: null,
  unitPrice: "625.00",
  quantity: 2,
  components: [
    {
      ...stock,
      groupName: null,
      name: "เค้กวานิลลา",
      variantLabel: null,
      quantity: 1,
      extraPrice: "0.00",
    },
    {
      ...stock,
      groupName: "คุกกี้",
      name: "คุกกี้เนย",
      variantLabel: null,
      quantity: 4,
      extraPrice: "0.00",
    },
    {
      ...stock,
      groupName: "คุกกี้",
      name: "แมคาเดเมีย",
      variantLabel: "ชิ้นเล็ก",
      quantity: 2,
      extraPrice: "10.00",
    },
  ],
  sale: null,
  lineTotal: "1250.00",
  images: [],
}

const render = (items: OrderType.Item[]) =>
  renderToStaticMarkup(
    createElement(OrderItems, { order: { items, instructions: null }, onImageError: () => {} }),
  )
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")

it("เซ็ตนับเป็นเซ็ต และแสดงของตามกลุ่มกับราคาที่บวก", () => {
  const text = render([item])
  expect(text).toContain("เซ็ตปีใหม่ เซ็ต ฿1,250 ฿625 × 2 เซ็ต")
  expect(text).toContain(
    "ของใน 1 เซ็ต เค้กวานิลลา 1 ชิ้น คุกกี้ คุกกี้เนย 4 ชิ้น แมคาเดเมีย (ชิ้นเล็ก) +฿10 ต่อชิ้น 2 ชิ้น",
  )
  expect(text).not.toContain("+฿0")
  expect(text.match(/ คุกกี้ /g)).toHaveLength(1)
})

it("สินค้าเดี่ยวไม่มีหน่วยเซ็ตและไม่มีของในเซ็ต", () => {
  const text = render([{ ...item, type: "SKU", name: "คุกกี้เนย", setId: null, components: [] }])
  expect(text).not.toContain("เซ็ต")
})
