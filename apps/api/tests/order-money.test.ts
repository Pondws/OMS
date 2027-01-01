import { describe, expect, it } from "vitest"

import { Prisma } from "../generated/prisma/client"
import type { OrderStatus } from "../generated/prisma/client"
import { moneySummary, orderTotals } from "../src/modules/order/order.money"

const decimal = (value: string) => new Prisma.Decimal(value)

const summary = (
  total: string,
  received = "0",
  refunded = "0",
  status: OrderStatus = "CONFIRMED",
  refundedAfterCompletion = "0",
) => {
  const { paymentStatus, ...amounts } = moneySummary({
    status,
    total: decimal(total),
    receivedAmount: decimal(received),
    refundedAmount: decimal(refunded),
    refundedAfterCompletion: decimal(refundedAfterCompletion),
  })
  return {
    paymentStatus,
    ...Object.fromEntries(Object.entries(amounts).map(([key, value]) => [key, value.toFixed(2)])),
  }
}

describe("orderTotals", () => {
  const lines = (...items: [string, number][]) =>
    items.map(([unitPrice, quantity]) => ({ unitPrice: decimal(unitPrice), quantity }))

  it("ผลรวมรายการ − ส่วนลด + ค่าส่ง โดยไม่เพี้ยนแบบ float", () => {
    const totals = orderTotals({
      lines: lines(["0.10", 3], ["1430.05", 2]),
      discount: decimal("100.20"),
      deliveryFee: decimal("60"),
    })
    expect(totals.itemsTotal.toFixed(2)).toBe("2860.40")
    expect(totals.total.toFixed(2)).toBe("2820.20")
  })
})

describe("สถานะเงิน", () => {
  it.each([
    ["ยังไม่รับเงิน", "100", "0", "0", "UNPAID"],
    ["รับไม่ครบ", "100", "99.99", "0", "PARTIAL"],
    ["รับครบพอดี", "100", "100", "0", "PAID"],
    ["รับเกิน", "100", "120", "0", "PAID"],
    ["คืนบางส่วนจนไม่ครบ", "100", "100", "0.01", "PARTIAL"],
    ["คืนส่วนที่เกิน", "100", "120", "20", "PAID"],
    ["คืนทั้งหมด", "100", "100", "100", "REFUNDED"],
    ["ยอดรวมเป็น 0", "0", "0", "0", "PAID"],
    ["ยอดรวมเป็น 0 และคืนทั้งหมด", "0", "50", "50", "REFUNDED"],
  ])("%s", (_label, total, received, refunded, expected) => {
    expect(summary(total, received, refunded).paymentStatus).toBe(expected)
  })
})

describe("มัดจำขั้นต่ำ", () => {
  it.each([
    ["499.99", "0.00"],
    ["500", "250.00"],
    ["500.01", "250.01"],
    ["1430", "715.00"],
  ])("ยอดรวม %s ต้องมัดจำ %s", (total, expected) => {
    expect(summary(total)).toMatchObject({ depositRequired: expected })
  })
})

describe("ยอดค้างและยอดที่ต้องคืน", () => {
  it.each<[string, OrderStatus, string, string, string, string, string]>([
    ["รับบางส่วน", "CONFIRMED", "715.50", "0", "715.50", "714.50", "0.00"],
    ["รับเกิน", "CONFIRMED", "1500", "20", "1480.00", "0.00", "50.00"],
    ["ยกเลิกหลังรับเงิน", "CANCELLED", "715", "15", "700.00", "0.00", "700.00"],
    ["ยกเลิกโดยไม่เคยรับเงิน", "CANCELLED", "0", "0", "0.00", "0.00", "0.00"],
  ])("%s", (_label, status, received, refunded, netReceived, outstanding, amountToReturn) => {
    expect(summary("1430", received, refunded, status)).toMatchObject({
      netReceived,
      outstanding,
      amountToReturn,
    })
  })
})

describe("คืนเงินหลังออเดอร์สำเร็จ ไม่นับเป็นยอดค้าง", () => {
  it.each([
    ["จ่ายครบแล้วคืนบางส่วน", "1000", "200", "200", "PAID", "0.00", "0.00"],
    ["จ่ายครบแล้วคืนทั้งหมด", "1000", "1000", "1000", "REFUNDED", "0.00", "0.00"],
    ["ยังค้างตอนสำเร็จ", "600", "0", "0", "PARTIAL", "400.00", "0.00"],
    ["ยังค้างตอนสำเร็จ แล้วคืนบางส่วน", "600", "200", "200", "PARTIAL", "400.00", "0.00"],
    ["ยังค้างตอนสำเร็จ แล้วคืนทั้งหมด", "600", "600", "600", "REFUNDED", "400.00", "0.00"],
    ["รับเกินแล้วคืนส่วนเกิน", "1200", "200", "200", "PAID", "0.00", "0.00"],
    ["รับเกินแล้วคืนไม่ครบส่วนเกิน", "1200", "150", "150", "PAID", "0.00", "50.00"],
    ["คืนก่อนสำเร็จยังนับ", "1000", "200", "0", "PARTIAL", "200.00", "0.00"],
    ["คืนทั้งก่อนและหลังสำเร็จ", "1000", "300", "200", "PARTIAL", "100.00", "0.00"],
  ])("%s", (_label, received, refunded, late, paymentStatus, outstanding, amountToReturn) => {
    expect(summary("1000", received, refunded, "COMPLETED", late)).toMatchObject({
      paymentStatus,
      outstanding,
      amountToReturn,
    })
  })
})
