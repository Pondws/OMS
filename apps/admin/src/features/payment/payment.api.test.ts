import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"
import { ORDER_KEY } from "@/lib/order-query-key"

import { paymentApi } from "./payment.api"
import { paymentMutations, paymentQueries } from "./payment.queries"

const saved = {
  id: "p",
  orderId: "o",
  kind: "RECEIPT",
  method: "CASH",
  status: "CONFIRMED",
  amount: "715.00",
}
const respond = (data: unknown) => vi.spyOn(apiClient, "post").mockResolvedValue({ data })

afterEach(() => vi.restoreAllMocks())

describe("paymentApi", () => {
  it("เรียกแต่ละคำสั่งถูก path", async () => {
    const post = respond({ data: saved })
    const receipt = { requestId: "r", orderId: "o", method: "CASH", amount: "715" } as const
    const refund = { ...receipt, reason: "ก" }

    await expect(paymentApi.receive(receipt)).resolves.toEqual(saved)
    await paymentApi.refund(refund)
    await paymentApi.confirm({ id: "p", amount: "700" })
    await paymentApi.reject({ id: "p", reason: "ก" })
    await paymentApi.void({ id: "p", reason: "ก" })

    expect(post.mock.calls).toEqual([
      ["/payments", receipt],
      ["/payments/refunds", refund],
      ["/payments/p/confirm", { amount: "700" }],
      ["/payments/p/reject", { reason: "ก" }],
      ["/payments/p/void", { reason: "ก" }],
    ])
  })

  it("คำตอบที่ยอดไม่ใช่ข้อความเป็น error", async () => {
    respond({ data: { ...saved, amount: 715 } })
    await expect(paymentApi.confirm({ id: "p", amount: "715" })).rejects.toThrow()
  })

  it("สลิปอัปโหลดเข้าที่เก็บส่วนตัวในโฟลเดอร์สลิป", async () => {
    const post = respond({ data: [{ path: "slips/a.webp", url: "https://signed" }] })
    await expect(paymentApi.uploadSlip(new File(["x"], "a.png"))).resolves.toBe("slips/a.webp")
    const [path, form] = post.mock.calls[0] as [string, FormData]
    expect([path, form.get("folder")]).toEqual(["/order-files", "slips"])
  })
})

it.each([
  ["สำเร็จ", () => Promise.resolve({ data: { data: saved } })],
  ["ไม่รู้ผล", () => Promise.reject(new Error("หมดเวลา"))],
])("%s ต้องโหลดออเดอร์และรายการเงินใหม่ทั้งหมด", async (_label, answer) => {
  vi.spyOn(apiClient, "post").mockImplementationOnce(answer)
  const client = new QueryClient()
  const keys = [
    [ORDER_KEY, "list"],
    [ORDER_KEY, "detail", "o"],
    paymentQueries.list({}).queryKey,
    paymentQueries.counts().queryKey,
    paymentQueries.slipCheck("p").queryKey,
  ]
  for (const key of keys) client.setQueryData(key, {})

  const confirm = new MutationObserver(client, paymentMutations(client).confirm)
  await confirm.mutate({ id: "p", amount: "715" }).catch(() => undefined)

  expect(keys.filter((key) => !client.getQueryState(key)?.isInvalidated)).toEqual([])
})
