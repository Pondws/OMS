import {
  queryOptions,
  skipToken,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

// ไม่ผ่าน index ของ product เพราะโมดูลนั้น import โมดูลนี้อยู่ จะวนกัน
import { PRODUCT } from "@/features/product/product.const"

import { inventoryApi } from "./inventory.api"
import { INVENTORY } from "./inventory.const"
import type { InventoryType } from "./inventory.types"

export const inventoryQueries = {
  list: (params: InventoryType.ListParams) =>
    queryOptions({
      queryKey: INVENTORY.queryKey.list(params),
      queryFn: () => inventoryApi.getAll(params),
    }),
  counts: () =>
    queryOptions({
      queryKey: INVENTORY.queryKey.counts,
      queryFn: inventoryApi.getCounts,
    }),
  detail: (id: string | null) =>
    queryOptions({
      queryKey: INVENTORY.queryKey.detail(id ?? ""),
      queryFn: id ? () => inventoryApi.getById(id) : skipToken,
    }),
  movements: (params: InventoryType.MovementParams) =>
    queryOptions({
      queryKey: INVENTORY.queryKey.movements(params),
      queryFn: () => inventoryApi.getMovements(params),
    }),
}

/** รายการสินค้าแสดงสต็อกรวมด้วย */
export const invalidateStock = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: INVENTORY.queryKey.all }),
    queryClient.invalidateQueries({ queryKey: PRODUCT.queryKey.lists }),
  ])

export function useAdjustInventory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: inventoryApi.adjust,
    onSuccess: () => invalidateStock(queryClient),
    // API อาจปรับสต็อกไปแล้วแม้จะหมดเวลา ไม่รอโหลดเสร็จ เพื่อให้ข้อความ error ขึ้นทันที
    onError: () => {
      void invalidateStock(queryClient)
    },
  })
}
