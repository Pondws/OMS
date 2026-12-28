import { queryOptions, skipToken, useMutation, useQueryClient } from "@tanstack/react-query"

import { MASTER_DATA_STALE_TIME } from "@/lib/stale-time"
import type { PaginationType } from "@/types/pagination-type"

import { productTagApi } from "./product-tag.api"
import { PRODUCT_TAG } from "./product-tag.const"
import type { ProductTagType } from "./product-tag.types"

export const productTagQueries = {
  list: (params: PaginationType) =>
    queryOptions({
      queryKey: PRODUCT_TAG.queryKey.list(params),
      queryFn: () => productTagApi.getAll(params),
      staleTime: MASTER_DATA_STALE_TIME,
    }),
  detail: (id?: string) =>
    queryOptions({
      queryKey: PRODUCT_TAG.queryKey.detail(id ?? ""),
      queryFn: id ? () => productTagApi.getById(id) : skipToken,
    }),
}

/** มี id = แก้ไข ไม่มี = สร้าง */
export function useSaveProductTag(id?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: ProductTagType.ProductTagForm) =>
      id ? productTagApi.update(id, data) : productTagApi.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCT_TAG.queryKey.all }),
    // API อาจบันทึกไปแล้วแม้จะหมดเวลา ไม่ล้าง detail เพราะจะไปทับฟอร์มที่กำลังกรอก
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCT_TAG.queryKey.lists })
    },
  })
}
