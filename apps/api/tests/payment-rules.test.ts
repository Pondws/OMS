import { describe, expect, it } from "vitest"

import {
  Prisma,
  type OrderStatus,
  type PaymentKind,
  type PaymentStatus,
  type UserRole,
} from "../generated/prisma/client"
import {
  moneyActions,
  paymentActions,
  pendingAmountOf,
  receiptLimits,
} from "../src/modules/payment/payment.rules"

const decimal = (value: string) => new Prisma.Decimal(value)
const payment = (kind: PaymentKind, status: PaymentStatus, amount = "100") => ({
  kind,
  status,
  amount: decimal(amount),
})

describe("receiptLimits", () => {
  const limits = (
    total: string,
    { received = "0", refunded = "0", pending = "0", status = "PENDING" as OrderStatus } = {},
  ) => {
    const { receivable, depositShortfall } = receiptLimits(
      {
        status,
        total: decimal(total),
        receivedAmount: decimal(received),
        refundedAmount: decimal(refunded),
        refundedAfterCompletion: new Prisma.Decimal(0),
      },
      decimal(pending),
    )
    return [receivable.toFixed(2), depositShortfall.toFixed(2)]
  }

  it.each<[string, string, Parameters<typeof limits>[1], string, string]>([
    ["ยังไม่รับเงิน", "1430.01", {}, "1430.01", "715.01"],
    ["หักรายการรอตรวจ", "1430", { pending: "715" }, "715.00", "0.00"],
    ["มัดจำมาบางส่วน", "1430", { received: "300", pending: "100" }, "1030.00", "315.00"],
    ["คืนมัดจำไปแล้ว", "1430", { received: "715", refunded: "715" }, "1430.00", "715.00"],
    ["ต่ำกว่า 500 ไม่ต้องมัดจำ", "499.99", {}, "499.99", "0.00"],
    ["ยืนยันออเดอร์แล้วไม่ดูมัดจำ", "1430", { status: "CONFIRMED" }, "1430.00", "0.00"],
    ["ยกเลิกแล้วรับไม่ได้", "1430", { status: "CANCELLED" }, "0.00", "0.00"],
    ["รอตรวจเกินยอดค้าง", "100", { received: "50", pending: "80" }, "0.00", "0.00"],
  ])("%s", (_label, total, state, receivable, shortfall) => {
    expect(limits(total, state)).toEqual([receivable, shortfall])
  })
})

it("ยอดรอตรวจนับเฉพาะเงินรับที่ยังไม่ตรวจ", () => {
  expect(
    pendingAmountOf([
      payment("RECEIPT", "PENDING", "0.10"),
      payment("RECEIPT", "PENDING", "0.20"),
      payment("RECEIPT", "CONFIRMED"),
      payment("RECEIPT", "REJECTED"),
      payment("RECEIPT", "VOIDED"),
      payment("REFUND", "CONFIRMED"),
    ]).toFixed(2),
  ).toBe("0.30")
})

describe("paymentActions", () => {
  it.each<[UserRole, PaymentKind, PaymentStatus, string, string[]]>([
    ["MANAGER", "RECEIPT", "PENDING", "0", ["CONFIRM", "REJECT", "VOID"]],
    ["STAFF", "RECEIPT", "PENDING", "0", ["CONFIRM", "REJECT"]],
    ["KITCHEN", "RECEIPT", "PENDING", "0", []],
    ["ADMIN", "RECEIPT", "CONFIRMED", "100", ["VOID"]],
    ["STAFF", "RECEIPT", "CONFIRMED", "100", []],
    ["MANAGER", "RECEIPT", "CONFIRMED", "99.99", []],
    ["MANAGER", "REFUND", "CONFIRMED", "0", ["VOID"]],
    ["MANAGER", "RECEIPT", "REJECTED", "500", []],
    ["MANAGER", "RECEIPT", "VOIDED", "500", []],
    ["MANAGER", "REFUND", "VOIDED", "500", []],
  ])("%s %s %s รับสุทธิ %s ทำได้ %j", (role, kind, status, net, expected) => {
    expect(paymentActions(role, payment(kind, status), decimal(net))).toEqual(expected)
  })
})

describe("moneyActions", () => {
  it.each<[UserRole, string, string, string[]]>([
    ["MANAGER", "100", "100", ["RECEIVE", "RECEIVE_BELOW_DEPOSIT", "REFUND"]],
    ["STAFF", "100", "100", ["RECEIVE"]],
    ["KITCHEN", "100", "100", []],
    ["MANAGER", "0", "0", []],
  ])("%s รับได้ %s รับสุทธิ %s ทำได้ %j", (role, receivable, net, expected) => {
    expect(
      moneyActions(role, { receivable: decimal(receivable), netReceived: decimal(net) }),
    ).toEqual(expected)
  })
})
