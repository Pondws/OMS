import { createElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { meQuery } from "@/lib/me-query"

import { OrderPayments } from "./order-payments"
import type { PaymentType } from "./payment.types"
import { pendingReceipt, pendingRefund } from "./pending-payment"

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }))

const REQUEST_ID = "0b0f7f0e-4c6f-4c55-9f0e-4b8a8b1f6a01"
const owner = { userId: "u1", orderId: "o1" }
const cash: PaymentType.ReceiveBody = {
  requestId: REQUEST_ID,
  orderId: "o1",
  method: "CASH",
  amount: "715",
}
const refund: PaymentType.RefundBody = { ...cash, amount: "50", reason: "ทำผิดสี" }

const money: PaymentType.OrderMoney = {
  netReceived: "100.00",
  outstanding: "715.00",
  amountToReturn: "0.00",
  pendingAmount: "0.00",
  receivable: "715.00",
  depositShortfall: "0.00",
  actions: ["RECEIVE", "REFUND"],
}

const openOrder = (userId = "u1", orderId = "o1") => {
  const client = new QueryClient()
  client.setQueryData(meQuery.queryKey, { id: userId } as never)
  const props = {
    orderId,
    orderName: "ออเดอร์ #1",
    money,
    isCompleted: false,
    payments: [],
    onImageError: () => {},
  }
  return renderToStaticMarkup(
    createElement(QueryClientProvider, { client }, createElement(OrderPayments, props)),
  )
}

beforeEach(() => {
  const items = new Map<string, string>()
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  })
})

describe("เปิดออเดอร์อีกครั้งหลังออกไปทั้งที่ยังไม่รู้ผล", () => {
  it("แสดงรายการที่ยังไม่รู้ผล และปิดปุ่มของเงินแบบนั้น", () => {
    pendingReceipt(owner).save(cash)
    const html = openOrder()
    expect(html).toContain("ยังไม่รู้ผล")
    expect(html).toContain("รับเงิน ฿715")
    expect(html).toMatch(/<button[^>]* disabled=""[^>]*>รับเงิน</)
    expect(html).not.toMatch(/<button[^>]* disabled=""[^>]*>คืนเงิน</)
  })

  it("รายการคืนเงินก็เช่นกัน", () => {
    pendingRefund(owner).save(refund)
    expect(openOrder()).toContain("คืนเงิน ฿50")
  })

  it("คนอื่นหรือออเดอร์อื่นไม่เห็น", () => {
    pendingReceipt(owner).save(cash)
    expect(openOrder("u2")).not.toContain("ยังไม่รู้ผล")
    expect(openOrder("u1", "o2")).not.toContain("ยังไม่รู้ผล")
  })
})

it("เก็บเนื้อหาครบทุกช่อง เพราะต้องส่งซ้ำเหมือนเดิม", () => {
  const transfer = { ...cash, method: "TRANSFER", slipPath: "slips/a.webp", reason: "ลด" } as const
  pendingReceipt(owner).save(transfer)
  pendingRefund(owner).save(refund)
  expect(pendingReceipt(owner).read()).toEqual(transfer)
  expect(pendingRefund(owner).read()).toEqual(refund)
})
