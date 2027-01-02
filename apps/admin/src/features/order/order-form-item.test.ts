import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import { OrderFormItemCard } from "./order-form-item"
import { cookieSet, orderDetail, savedSetOf, setItem } from "./order-form.fixtures"
import { getEditValues } from "./order-form.saved"
import { chooseSet, type SetPicks } from "./order-form.sets"
import type { OrderFormItem, SavedSetItem, SetItem } from "./order-form.values"
import type { OrderType } from "./order.types"

const EXAMPLE: SetPicks = { drink: { cocoa: 1 }, cookie: { butter: 4, nut: 2 } }
const savedLine = (override: Partial<OrderType.Item> = {}) =>
  getEditValues(orderDetail({ items: [savedSetOf(EXAMPLE, override)] })).items[0] as SavedSetItem
const changedLine = (picks: SetPicks) => chooseSet(cookieSet(), picks, savedLine()) as SetItem

const noop = () => {}
const render = (item: OrderFormItem) => {
  const html = renderToStaticMarkup(
    createElement(OrderFormItemCard, {
      item,
      lineTotal: "1250.00",
      shortages: new Map(),
      onQuantityChange: noop,
      onAcceptPrice: noop,
      onEdit: noop,
      onRemove: noop,
      onRestore: noop,
    }),
  )
  const buttons = [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].map(
    ([, attributes, content]) => ({
      text: content.replace(/<[^>]*>/g, ""),
      disabled: /\sdisabled=""/.test(attributes),
    }),
  )
  return { text: html.replace(/<[^>]*>/g, " "), buttons: buttons.filter(({ text }) => text) }
}

it("เซ็ตที่บันทึกแล้วมีปุ่มเปลี่ยนของ เซ็ตที่ขายไม่ได้ปุ่มปิดพร้อมเหตุผล", () => {
  const open = render(savedLine())
  expect(open.buttons).toEqual([{ text: "เปลี่ยนของในเซ็ต", disabled: false }])
  expect(open.text).not.toContain("ขายไม่ได้แล้ว")

  const sale = { available: 2, maxQuantity: 2, canChange: false }
  const closed = render(savedLine({ sale }))
  expect(closed.buttons).toEqual([{ text: "เปลี่ยนของในเซ็ต", disabled: true }])
  expect(closed.text).toContain("เซ็ตนี้ขายไม่ได้แล้ว จึงเปลี่ยนของไม่ได้")
})

it("เปลี่ยนของแล้วบอกราคาเดิมกับราคาใหม่เมื่อไม่เท่ากัน และกลับไปใช้ของเดิมได้", () => {
  const dearer = render(changedLine({ drink: { cocoa: 1 }, cookie: { butter: 3, nut: 3 } }))
  expect(dearer.text).toContain("ราคาเดิม ฿625 ราคาใหม่ ฿635")
  expect(dearer.text).not.toContain("ราคาตอนสั่ง")
  expect(dearer.buttons.map(({ text }) => text)).toEqual(["เปลี่ยนของในเซ็ต", "ใช้ของเดิม"])

  const equal = render(changedLine({ drink: { cocoa: 1 }, cookie: { choc: 4, nut: 2 } }))
  expect(equal.text).toContain("เปลี่ยนของแล้ว ยังไม่ได้บันทึก")
  expect(equal.text).not.toContain("ราคาใหม่")
})

it("API ไม่รับของที่เปลี่ยน ให้กลับไปใช้ของเดิมแทนการลบ ส่วนเซ็ตใหม่ยังต้องลบ", () => {
  const refusal = { reason: "SET_CHANGED", currentSet: null } as const
  const changed = changedLine({ drink: { tea: 1 }, cookie: { butter: 6 } })
  const saved = render({ ...changed, refusal })
  expect(saved.buttons.map(({ text }) => text)).toEqual(["ใช้ของเดิม"])
  expect(saved.text).toContain("เซ็ตนี้ขายไม่ได้แล้ว กรุณาใช้ของเดิมในราคาเดิม")
  const latest = render({ ...changed, refusal: { ...refusal, currentSet: cookieSet() } })
  expect(latest.buttons.map(({ text }) => text)).toEqual(["ใช้เซ็ตล่าสุด", "ใช้ของเดิม"])

  const added = render(setItem(EXAMPLE, { refusal }))
  expect(added.buttons.map(({ text }) => text)).toEqual(["ลบออกจากออเดอร์"])
})
