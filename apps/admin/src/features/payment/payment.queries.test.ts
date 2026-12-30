import { QueryClient } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"
import { ORDER_KEY } from "@/lib/order-query-key"

import { paymentApi } from "./payment.api"
import { paymentQueries } from "./payment.queries"

afterEach(() => vi.restoreAllMocks())

const respond = (data: unknown) => vi.spyOn(apiClient, "get").mockResolvedValue({ data })

const row = {
  id: "p",
  kind: "RECEIPT",
  method: "TRANSFER",
  status: "PENDING",
  amount: "715.00",
  createdAt: "2026-12-18T09:00:00.000Z",
  canCheck: true,
  order: { id: "o", number: 1042, customerName: null },
}
const list = {
  data: [row],
  meta: { total: 1, totalPages: 1 },
  totals: { received: "715.00", refunded: "0.00" },
}
const slipCheck = {
  id: "p",
  status: "PENDING",
  amount: "715.00",
  slip: { url: "https://signed", smallUrl: null },
  actions: ["CONFIRM", "REJECT"],
  order: { id: "o", number: 1042, outstanding: "1430.00" },
}

describe("paymentApi", () => {
  it("โหลดรายการพร้อมยอดรวม จำนวนรอตรวจ และสลิปที่จะตรวจ", async () => {
    const get = respond(list)
    await expect(paymentApi.getAll({ view: "pending" })).resolves.toEqual(list)
    expect(get).toHaveBeenCalledWith("/payments", { params: { view: "pending" } })

    respond({ data: { pending: 3 } })
    await expect(paymentApi.getCounts()).resolves.toEqual({ pending: 3 })
    expect(get).toHaveBeenLastCalledWith("/payments/counts")

    respond({ data: slipCheck })
    await expect(paymentApi.getSlipCheck("p")).resolves.toEqual(slipCheck)
    expect(get).toHaveBeenLastCalledWith("/payments/p")
  })

  it.each([
    ["ไม่มียอดรวม", { ...list, totals: undefined }],
    ["ยอดรวมไม่ใช่ข้อความ", { ...list, totals: { received: 715, refunded: 0 } }],
    ["สถานะที่ไม่รู้จัก", { ...list, data: [{ ...row, status: "NEW" }] }],
  ])("%s เป็น error", async (_label, data) => {
    respond(data)
    await expect(paymentApi.getAll({})).rejects.toThrow()
  })
})

const keys = [
  paymentQueries.list({ view: "pending" }).queryKey,
  paymentQueries.counts().queryKey,
  paymentQueries.slipCheck("p").queryKey,
]

it("ทุก key ไม่ซ้ำกัน และอยู่ใต้ ORDER_KEY การแก้ออเดอร์และลบลูกค้าจึงมีผลกับรายการเงินด้วย", async () => {
  expect(new Set(keys.map((key) => JSON.stringify(key))).size).toBe(keys.length)

  const client = new QueryClient()
  for (const key of keys) client.setQueryData<unknown>(key, {})
  await client.invalidateQueries({ queryKey: [ORDER_KEY] })
  expect(keys.filter((key) => !client.getQueryState(key)?.isInvalidated)).toEqual([])

  client.removeQueries({ queryKey: [ORDER_KEY] })
  expect(keys.map((key) => client.getQueryData(key))).toEqual([undefined, undefined, undefined])
})
