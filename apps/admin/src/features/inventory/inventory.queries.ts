import { queryOptions, skipToken, useMutation, useQueryClient } from "@tanstack/react-query"

import type { PaginationType } from "@/types/pagination-type"

import { inventoryApi } from "./inventory.api"
import { INVENTORY } from "./inventory.const"

export const inventoryQueries = {
  list: (params: PaginationType) =>
    queryOptions({
      queryKey: INVENTORY.queryKey.list(params),
      queryFn: () => inventoryApi.getAll(params),
    }),
  detail: (id: string | null) =>
    queryOptions({
      queryKey: INVENTORY.queryKey.detail(id ?? ""),
      queryFn: id ? () => inventoryApi.getById(id) : skipToken,
    }),
}

export function useAdjustInventory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: inventoryApi.adjust,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: INVENTORY.queryKey.all }),
    // API อาจปรับสต็อกไปแล้วแม้จะหมดเวลา ไม่รอโหลดเสร็จ เพื่อให้ข้อความ error ขึ้นทันที
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: INVENTORY.queryKey.all })
    },
  })
}
