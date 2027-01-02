import {
  environmentManager,
  MutationObserver,
  QueryClient,
  QueryObserver,
} from "@tanstack/react-query"
import { AxiosError, type AxiosResponse } from "axios"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { PRODUCT } from "@/features/product/product.const"
import { apiClient } from "@/lib/api-client"

import { INVENTORY } from "./inventory.const"
import {
  adjustInventoryMutation,
  invalidateStock,
  INVENTORY_REFETCH_MS,
  inventoryQueries,
} from "./inventory.queries"

const detail = {
  id: "k",
  sku: "CHOC-1",
  stock: 11,
  reserved: 0,
  stockStatus: "IN_STOCK" as const,
  status: "ACTIVE" as const,
  product: { id: "p", name: "เค้ก", coverUrl: null },
  variantLabel: "",
  recentMovement: [],
  movementCount: 0,
}

afterEach(() => vi.restoreAllMocks())

it("ปรับสต็อกแล้วล้างสต็อกและรายการสินค้า แต่ไม่แตะ detail ของสินค้า", async () => {
  const queryClient = new QueryClient()
  const stale = [
    INVENTORY.queryKey.list({ page: 1 }),
    INVENTORY.queryKey.detail("1"),
    INVENTORY.queryKey.movements({ skuId: "1" }),
    PRODUCT.queryKey.list({ page: 1 }),
  ]
  const detail = PRODUCT.queryKey.detail("1")
  for (const key of [...stale, detail]) queryClient.setQueryData(key, {})

  await invalidateStock(queryClient)

  for (const key of stale) expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
  expect(queryClient.getQueryState(detail)?.isInvalidated).toBe(false)
})

describe("สต็อกของ SKU ที่เปิดแผงอยู่", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // ไม่มี window ถ้าไม่ตั้ง refetchInterval จะไม่ทำงานเลย
    environmentManager.setIsServer(() => false)
  })
  afterEach(() => {
    environmentManager.setIsServer(() => true)
    vi.useRealTimers()
  })

  const open = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const observer = new QueryObserver(client, inventoryQueries.detail("k"))
    return { observer, close: observer.subscribe(() => undefined) }
  }

  it("โหลดยอดใหม่เองทุก 30 วินาที และหยุดเมื่อปิดแผง", async () => {
    const get = vi
      .spyOn(apiClient, "get")
      .mockResolvedValueOnce({ data: { data: detail } })
      .mockResolvedValue({ data: { data: { ...detail, stock: 16 } } })
    const { observer, close } = open()
    await vi.advanceTimersByTimeAsync(0)
    expect(observer.getCurrentResult().data?.stock).toBe(11)

    expect(INVENTORY_REFETCH_MS).toBe(30_000)
    await vi.advanceTimersByTimeAsync(INVENTORY_REFETCH_MS)
    expect(observer.getCurrentResult().data?.stock).toBe(16)

    close()
    const calls = get.mock.calls.length
    await vi.advanceTimersByTimeAsync(INVENTORY_REFETCH_MS * 3)
    expect(get).toHaveBeenCalledTimes(calls)
  })

  it.each([
    ["ไม่พบ SKU แล้ว ไม่ถามซ้ำ", 404, 1],
    ["ระบบขัดข้อง ลองต่อเอง", 500, 3],
  ])("%s", async (_label, status, calls) => {
    const error = new AxiosError("ไม่สำเร็จ", undefined, undefined, undefined, {
      status,
    } as AxiosResponse)
    const get = vi.spyOn(apiClient, "get").mockRejectedValue(error)
    const { close } = open()
    await vi.advanceTimersByTimeAsync(INVENTORY_REFETCH_MS * 2 + 1_000)
    expect(get).toHaveBeenCalledTimes(calls)
    close()
  })
})

it("บันทึกแล้วแต่โหลดใหม่ไม่สำเร็จ ยอดที่แสดงยังเป็นยอดหลังบันทึก", async () => {
  const movement = {
    id: "m",
    delta: 2,
    stockAfter: 13,
    reason: "RESTOCK",
    note: null,
    createdById: "u",
    createdAt: "2026-01-02T00:00:00.123Z",
  }
  vi.spyOn(apiClient, "post").mockResolvedValue({
    data: { data: { skuId: "k", stock: 13, stockStatus: "IN_STOCK", movement } },
  })
  const client = new QueryClient()
  const { queryKey } = inventoryQueries.detail("k")
  client.setQueryData(queryKey, detail)

  const save = new MutationObserver(client, adjustInventoryMutation(client))
  await save.mutate({ skuId: "k", type: "RESTOCK", quantity: 2 })

  expect(client.getQueryData(queryKey)).toEqual({ ...detail, stock: 13 })
  expect(client.getQueryState(queryKey)?.isInvalidated).toBe(true)
})
