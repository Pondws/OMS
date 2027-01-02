import {
  mutationOptions,
  queryOptions,
  skipToken,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

// ไม่ผ่าน index ของ product เพราะโมดูลนั้น import โมดูลนี้อยู่ จะวนกัน
import { PRODUCT } from "@/features/product/product.const"
import { isNotFoundError } from "@/lib/handle-error"

import { inventoryApi } from "./inventory.api"
import { INVENTORY } from "./inventory.const"
import type { InventoryType } from "./inventory.types"

export const INVENTORY_REFETCH_MS = 30_000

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
      refetchInterval: ({ state }) => (isNotFoundError(state.error) ? false : INVENTORY_REFETCH_MS),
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

export const adjustInventoryMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: inventoryApi.adjust,
    onSuccess: ({ skuId, stock, stockStatus }) => {
      // ถ้าโหลดใหม่ไม่สำเร็จ แผงจะได้ไม่แสดงยอดก่อนบันทึก
      queryClient.setQueryData(
        inventoryQueries.detail(skuId).queryKey,
        (detail) => detail && { ...detail, stock, stockStatus },
      )
      return invalidateStock(queryClient)
    },
    // API อาจปรับสต็อกไปแล้วแม้จะหมดเวลา ไม่รอโหลดเสร็จ เพื่อให้ข้อความ error ขึ้นทันที
    onError: () => {
      void invalidateStock(queryClient)
    },
  })

export const useAdjustInventory = () => useMutation(adjustInventoryMutation(useQueryClient()))
