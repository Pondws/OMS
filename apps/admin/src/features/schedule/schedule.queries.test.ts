import { QueryClient } from "@tanstack/react-query"
import { afterEach, expect, it, vi } from "vitest"

import { ORDER } from "@/features/order"
import { apiClient } from "@/lib/api-client"
import { ORDER_KEY } from "@/lib/order-query-key"

import { stop } from "./schedule.fixtures"
import { scheduleQueries } from "./schedule.queries"

const DAY = "2027-01-01"
const body = { data: { orders: [stop], overdue: [] }, meta: { total: 1, overdueTotal: 0 } }

afterEach(() => vi.restoreAllMocks())

const load = (data: unknown) => {
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data })
  const query = scheduleQueries.schedule({ day: DAY })
  return { get, result: new QueryClient().fetchQuery({ ...query, retry: false }) }
}

it("ส่งวันไปที่ API", async () => {
  const { get, result } = load(body)
  await expect(result).resolves.toEqual(body)
  expect(get).toHaveBeenCalledWith("/orders/schedule", {
    params: { day: DAY },
  })
})

it("คำตอบผิดรูปแบบเป็น error ไม่ใช่ตารางที่ข้อมูลขาด", async () => {
  const broken = { ...stop, outstanding: undefined }
  await expect(load({ ...body, data: { orders: [broken], overdue: [] } }).result).rejects.toThrow()
})

it("โหลดใหม่เองทุก 30 วินาที และ key ของแต่ละวันไม่ซ้ำกัน", () => {
  const keys = [
    scheduleQueries.schedule({ day: DAY }),
    scheduleQueries.schedule({ day: "2027-01-02" }),
  ]
  expect(keys.map(({ refetchInterval }) => refetchInterval)).toEqual([30_000, 30_000])
  expect(new Set(keys.map(({ queryKey }) => JSON.stringify(queryKey))).size).toBe(2)
})

it.each([
  ["สร้างออเดอร์หรือลบลูกค้า", ORDER.queryKey.lists],
  ["เปลี่ยนสถานะหรือรับเงิน", [ORDER_KEY]],
])("%sแล้วตารางโหลดใหม่ด้วย", async (_label, queryKey) => {
  const client = new QueryClient()
  const key = scheduleQueries.schedule({ day: DAY }).queryKey
  client.setQueryData(key, body as never)
  await client.invalidateQueries({ queryKey })
  expect(client.getQueryState(key)?.isInvalidated).toBe(true)
})
