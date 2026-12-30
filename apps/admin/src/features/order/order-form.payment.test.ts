import { expect, it } from "vitest"

import { skuItem, validValues } from "./order-form.fixtures"
import { getDepositRequired, getFormReceipt } from "./order-form.payment"

// ค่าเดียวกับเทสต์มัดจำของ API
it.each([
  ["499.99", "0.00"],
  ["500.00", "250.00"],
  ["500.01", "250.01"],
  ["1430.00", "715.00"],
])("ยอดรวม %s ต้องมัดจำ %s", (total, expected) => {
  expect(getDepositRequired(total)).toBe(expected)
})

const amountOf = (override: Parameters<typeof validValues>[0]) =>
  getFormReceipt(validValues(override), false)?.receipt.amount

it("ยอดเปลี่ยนตามออเดอร์ จนกว่าจะพิมพ์ยอดมัดจำเอง", () => {
  const deposit = { paymentChoice: "DEPOSIT", deliveryFee: "0" } as const
  expect(amountOf({ ...deposit, items: [skuItem({ quantity: "2" })] })).toBe("450.00")
  expect(amountOf({ ...deposit, items: [skuItem({ quantity: "4" })] })).toBe("900.00")
  expect(amountOf({ ...deposit, items: [skuItem()], depositAmount: "500" })).toBe("500")
  expect(amountOf({ ...deposit, paymentChoice: "FULL", depositAmount: "500" })).toBe("2100.50")
})

it("ออเดอร์ที่ไม่ต้องมัดจำ ให้กรอกยอดเอง", () => {
  const items = [skuItem({ quantity: "1" })]
  expect(amountOf({ paymentChoice: "DEPOSIT", items, deliveryFee: "0" })).toBe("")
})

it("ยังไม่ชำระ ยังไม่เลือก หรือยังไม่มียอดรวม ไม่มีเงินให้รับ", () => {
  expect(amountOf({ paymentChoice: "NONE" })).toBeUndefined()
  expect(amountOf({ paymentChoice: "" })).toBeUndefined()
  expect(amountOf({ paymentChoice: "FULL", discount: "9999" })).toBeUndefined()
})
