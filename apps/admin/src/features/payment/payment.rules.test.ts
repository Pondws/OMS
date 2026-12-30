import { describe, expect, it } from "vitest"

import {
  checkReason,
  checkReceipt,
  checkRefund,
  compareWithSlip,
  suggestReceiptAmount,
  suggestRefundAmount,
  toReceiptBody,
  type ReceiptLimits,
  type ReceiptValues,
} from "./payment.rules"

const limits: ReceiptLimits = {
  receivable: "1430.00",
  depositShortfall: "715.00",
  canReceiveLess: false,
}
const values = (override: Partial<ReceiptValues> = {}): ReceiptValues => ({
  method: "CASH",
  amount: "715",
  slip: null,
  reason: "",
  ...override,
})
const fields = (override: Partial<ReceiptValues>, changed: Partial<ReceiptLimits> = {}) =>
  Object.keys(checkReceipt(values(override), { ...limits, ...changed }))

describe("checkReceipt", () => {
  it.each<[string, Partial<ReceiptValues>, string[]]>([
    ["มัดจำพอดี", { amount: " 715.00 " }, []],
    ["เต็มจำนวน", { amount: "1430" }, []],
    ["เกินยอดค้าง", { amount: "1430.01" }, ["amount"]],
    ["ว่าง", { amount: "" }, ["amount"]],
    ["ศูนย์", { amount: "0.00" }, ["amount"]],
    ["ทศนิยมเกิน", { amount: "715.001" }, ["amount"]],
    ["ไม่ได้เลือกวิธี", { method: "" }, ["method"]],
    ["โอนโดยไม่มีสลิป", { method: "TRANSFER" }, ["slip"]],
  ])("%s", (_label, override, expected) => expect(fields(override)).toEqual(expected))

  it("ต่ำกว่ามัดจำ พนักงานแก้ที่ยอด ส่วนผู้จัดการใส่เหตุผล", () => {
    expect(fields({ amount: "714.99", reason: "ขอผ่อน" })).toEqual(["amount"])
    expect(fields({ amount: "714.99" }, { canReceiveLess: true })).toEqual(["reason"])
    expect(fields({ amount: "714.99", reason: "ขอผ่อน" }, { canReceiveLess: true })).toEqual([])
  })
})

describe("toReceiptBody", () => {
  it("ส่งเฉพาะช่องที่ใช้จริง เพราะ API ไม่รับสลิปของเงินสด", () => {
    const slip = { path: "slips/a.webp", url: "blob:a" }
    const filled = values({ slip, amount: " 715 ", reason: "ค้างจากที่เคยกรอก" })
    expect(toReceiptBody(filled, limits)).toEqual({ method: "CASH", amount: "715" })
    expect(toReceiptBody({ ...filled, method: "TRANSFER" }, limits)).toEqual({
      method: "TRANSFER",
      amount: "715",
      slipPath: "slips/a.webp",
    })
    expect(toReceiptBody({ ...filled, amount: "100" }, limits)).toHaveProperty("reason")
  })
})

it("เสนอมัดจำก่อน ถ้าครบแล้วเสนอยอดที่เหลือ", () => {
  expect(suggestReceiptAmount(limits)).toBe("715.00")
  expect(suggestReceiptAmount({ ...limits, depositShortfall: "0.00" })).toBe("1430.00")
})

it("เสนอยอดคืนเมื่อออเดอร์มียอดที่ต้องคืนเท่านั้น", () => {
  expect(suggestRefundAmount({ amountToReturn: "70.00" })).toBe("70.00")
  expect(suggestRefundAmount({ amountToReturn: "0.00" })).toBe("")
})

describe("checkRefund", () => {
  const refund = { method: "CASH" as const, amount: "715", reason: "ลูกค้ายกเลิก" }
  it("ไม่เกินที่รับไว้ และต้องมีวิธีกับเหตุผล", () => {
    expect(checkRefund(refund, "715.00")).toEqual({})
    expect(Object.keys(checkRefund({ ...refund, amount: "715.01" }, "715.00"))).toEqual(["amount"])
    expect(Object.keys(checkRefund({ method: "", amount: "", reason: " " }, "1"))).toEqual([
      "method",
      "amount",
      "reason",
    ])
  })
})

it("เหตุผลต้องมีตัวอักษรที่มองเห็น และไม่ยาวเกินที่ API รับ", () => {
  expect(checkReason("ก")).toBeUndefined()
  expect(checkReason("\u200b")).toBeDefined()
  expect(checkReason("ก".repeat(201))).toBeDefined()
})

describe("compareWithSlip", () => {
  const compare = (amount: string) =>
    compareWithSlip(amount, { recorded: "715.00", outstanding: "1000.00" })

  it("บอกว่ายอดต่างจากที่บันทึก และเกินยอดค้างเท่าไร", () => {
    expect(compare("715")).toEqual({ isDifferent: false, excess: null })
    expect(compare("700.50")).toEqual({ isDifferent: true, excess: null })
    expect(compare("1000.25")).toEqual({ isDifferent: true, excess: "0.25" })
    expect(compare("7x")).toEqual({ isDifferent: false, excess: null })
  })
})
