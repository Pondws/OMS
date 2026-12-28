import { queryOptions, skipToken, useMutation, useQueryClient } from "@tanstack/react-query"

import { MASTER_DATA_STALE_TIME } from "@/lib/stale-time"
import type { PaginationType } from "@/types/pagination-type"

import { productCategoryApi } from "./product-category.api"
import { PRODUCT_CATEGORY } from "./product-category.const"
import type { ProductCategoryType } from "./product-category.types"

export const productCategoryQueries = {
  list: (params: PaginationType) =>
    queryOptions({
      queryKey: PRODUCT_CATEGORY.queryKey.list(params),
      queryFn: () => productCategoryApi.getAll(params),
      staleTime: MASTER_DATA_STALE_TIME,
    }),
  detail: (id?: string) =>
    queryOptions({
      queryKey: PRODUCT_CATEGORY.queryKey.detail(id ?? ""),
      queryFn: id ? () => productCategoryApi.getById(id) : skipToken,
    }),
}

/** มี id = แก้ไข ไม่มี = สร้าง */
export function useSaveProductCategory(id?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: ProductCategoryType.ProductCategoryForm) =>
      id ? productCategoryApi.update(id, data) : productCategoryApi.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCT_CATEGORY.queryKey.all }),
    // API อาจบันทึกไปแล้วแม้จะหมดเวลา ไม่ล้าง detail เพราะจะไปทับฟอร์มที่กำลังกรอก
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCT_CATEGORY.queryKey.lists })
    },
  })
}
