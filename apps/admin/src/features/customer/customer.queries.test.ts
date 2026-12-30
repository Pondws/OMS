import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { afterEach, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"
import { ORDER_KEY } from "@/lib/order-query-key"

import { customerQueries, deleteCustomerMutation } from "./customer.queries"

afterEach(() => vi.restoreAllMocks())

const item = (id: string, phone: string) => ({
  id,
  name: "สมใจ",
  phone,
  email: null,
  orderCount: 0,
  totalSpent: "0.00",
  lastOrderedAt: null,
})
const respond = (data: unknown[]) =>
  vi
    .spyOn(apiClient, "get")
    .mockResolvedValue({ data: { data, meta: { total: data.length, totalPages: 1 } } })
const find = (phone: string) => new QueryClient().fetchQuery(customerQueries.byPhone(phone))

it("หาเจ้าของเบอร์ที่ตรงทั้งเบอร์ ไม่ใช่เบอร์ที่มีเลขนี้อยู่ข้างใน", async () => {
  respond([item("a", "0812345678"), item("b", "812345678")])
  await expect(find("812345678")).resolves.toMatchObject({ id: "b" })
})

it("ไม่มีใครใช้เบอร์นี้คืน null", async () => {
  respond([item("a", "0812345678")])
  await expect(find("812345678")).resolves.toBeNull()
})

const orderKeys = [
  [ORDER_KEY, "list", { customerId: "a" }],
  [ORDER_KEY, "detail", "o"],
]
const clientWithOrders = () => {
  const client = new QueryClient()
  for (const key of orderKeys) client.setQueryData<unknown>(key, { customerName: "สมใจ" })
  return client
}
const erase = (client: QueryClient) =>
  new MutationObserver(client, deleteCustomerMutation(client)).mutate("a")

it("ลบลูกค้าแล้วไม่เหลือชื่อ เบอร์ และที่อยู่ในออเดอร์ที่ cache ไว้", async () => {
  vi.spyOn(apiClient, "delete").mockResolvedValue({ data: "" })
  const client = clientWithOrders()
  await erase(client)
  expect(orderKeys.map((key) => client.getQueryData(key))).toEqual([undefined, undefined])
})

it("ลบไม่สำเร็จ ออเดอร์ที่ cache ไว้ยังอยู่", async () => {
  vi.spyOn(apiClient, "delete").mockRejectedValue(new Error("มีออเดอร์ที่ยังไม่จบ"))
  const client = clientWithOrders()
  await expect(erase(client)).rejects.toThrow()
  expect(client.getQueryData(orderKeys[1])).toBeDefined()
})
