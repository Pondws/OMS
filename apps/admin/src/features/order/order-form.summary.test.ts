import { expect, it } from "vitest"

import { customItem, skuItem, validValues } from "./order-form.fixtures"
import { getOrderSummary } from "./order-form.summary"

it("ยอดรวม = รายการ − ส่วนลด + ค่าส่ง", () => {
  expect(getOrderSummary(validValues({ discount: "100.25" }))).toEqual({
    lineTotals: ["900.00", "1200.50"],
    itemsTotal: "2100.50",
    discount: "100.25",
    deliveryFee: "60.00",
    total: "2060.25",
  })
})

it("รับที่ร้านไม่คิดค่าส่งที่กรอกค้างไว้", () => {
  expect(getOrderSummary(validValues({ fulfillment: "PICKUP" }))).toMatchObject({
    deliveryFee: "0.00",
    total: "2100.50",
  })
})

it("0.10 × 3 ได้ 0.30 พอดี และจำนวนมากไม่เพี้ยน", () => {
  const items = [
    customItem({ unitPrice: "0.10", quantity: "3" }),
    customItem({ unitPrice: "9999999999.99", quantity: "10000" }),
  ]
  expect(getOrderSummary(validValues({ items })).lineTotals).toEqual(["0.30", "99999999999900.00"])
})

it("ค่าที่ยังกรอกไม่เสร็จนับเป็น 0", () => {
  const values = validValues({ items: [skuItem({ quantity: "" })], deliveryFee: "6x" })
  expect(getOrderSummary(values).total).toBe("0.00")
})

it("ส่วนลดเกินราคารายการ ยังไม่มียอดรวม", () => {
  expect(getOrderSummary(validValues({ discount: "2100.51" })).total).toBeNull()
})
