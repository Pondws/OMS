import { MutationObserver, QueryClient, QueryObserver } from "@tanstack/react-query"
import { AxiosError, type AxiosResponse } from "axios"
import { afterEach, expect, it, vi } from "vitest"

import { PAYMENT } from "@/features/payment"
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
  PAYMENT.queryKey.list({ page: 1 }),
]
const clientWithOrders = () => {
  const client = new QueryClient()
  for (const key of orderKeys) client.setQueryData<unknown>(key, { customerName: "สมใจ" })
  return client
}
const erase = (client: QueryClient) =>
  new MutationObserver(client, deleteCustomerMutation(client)).mutate({
    id: "a",
    shownOrderIds: ["o"],
  })

it("ลบลูกค้าแล้วไม่เหลือชื่อ เบอร์ และที่อยู่ในออเดอร์และรายการเงินที่ cache ไว้", async () => {
  vi.spyOn(apiClient, "delete").mockResolvedValue({ data: "" })
  const client = clientWithOrders()
  await erase(client)
  expect(orderKeys.map((key) => client.getQueryData(key))).toEqual([
    undefined,
    undefined,
    undefined,
  ])
})

const openOrder = (id: string) => ({
  id,
  number: 1001,
  outstanding: "100.00",
  amountToReturn: "0.00",
  pendingAmount: "0.00",
})

it("ลบไม่ได้เพราะมีเงินค้างที่ยังไม่เห็น กล่องแสดงรายการล่าสุดจากคำตอบ", async () => {
  const response = { status: 409, data: { message: "x", data: [openOrder("o"), openOrder("p")] } }
  vi.spyOn(apiClient, "delete").mockRejectedValue(
    new AxiosError("x", undefined, undefined, undefined, response as AxiosResponse),
  )
  const client = new QueryClient()
  const { queryKey } = customerQueries.openMoney("a")
  client.setQueryData(queryKey, [openOrder("o")])
  await expect(erase(client)).rejects.toThrow()
  expect(client.getQueryData(queryKey)?.map(({ id }) => id)).toEqual(["o", "p"])
})

it("ลบไม่ได้เพราะเรื่องอื่น รายการเงินค้างในกล่องยังอยู่", async () => {
  vi.spyOn(apiClient, "delete").mockRejectedValue(new Error("x"))
  const client = new QueryClient()
  const { queryKey } = customerQueries.openMoney("a")
  client.setQueryData(queryKey, [openOrder("o")])
  await expect(erase(client)).rejects.toThrow()
  expect(client.getQueryData(queryKey)).toHaveLength(1)
})

const failWith = (status?: number) => {
  const response = status ? ({ status, data: {} } as AxiosResponse) : undefined
  vi.spyOn(apiClient, "delete").mockRejectedValue(
    new AxiosError("x", undefined, undefined, undefined, response),
  )
}

it("API ไม่ยอมลบ ออเดอร์ที่ cache ไว้ยังอยู่", async () => {
  failWith(409)
  const client = clientWithOrders()
  await expect(erase(client)).rejects.toThrow()
  expect(client.getQueryData(orderKeys[1])).toBeDefined()
})

it.each([
  ["คำตอบมาไม่ถึง", undefined],
  ["API ล่มกลางทาง", 500],
  ["ลูกค้าถูกลบไปก่อนแล้ว", 404],
])("%s ไม่เหลือข้อมูลลูกค้าในออเดอร์และรายการเงินที่ cache ไว้ เพราะอาจลบไปแล้ว", async (_, status) => {
  failWith(status)
  const client = clientWithOrders()
  await expect(erase(client)).rejects.toThrow()
  expect(orderKeys.map((key) => client.getQueryData(key))).toEqual([
    undefined,
    undefined,
    undefined,
  ])
})

it("คำตอบมาไม่ถึง ประวัติออเดอร์ที่เปิดอยู่โหลดใหม่", async () => {
  failWith()
  const client = clientWithOrders()
  const queryFn = vi.fn().mockResolvedValue({ customerName: null })
  const observer = new QueryObserver(client, {
    queryKey: orderKeys[0],
    queryFn,
    staleTime: Infinity,
  })
  const stop = observer.subscribe(() => {})
  await expect(erase(client)).rejects.toThrow()
  await vi.waitFor(() => expect(observer.getCurrentResult().data).toEqual({ customerName: null }))
  stop()
})
