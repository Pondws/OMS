import { QueryClient } from "@tanstack/react-query"
import { afterEach, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { customerQueries } from "./customer.queries"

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
