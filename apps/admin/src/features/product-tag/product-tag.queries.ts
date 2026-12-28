import { queryOptions, skipToken, useMutation, useQueryClient } from "@tanstack/react-query"

import type { PaginationType } from "@/types/pagination-type"

import { productTagApi } from "./product-tag.api"
import { PRODUCT_TAG } from "./product-tag.const"
import type { ProductTagType } from "./product-tag.types"

export const productTagQueries = {
  list: (params: PaginationType) =>
    queryOptions({
      queryKey: PRODUCT_TAG.queryKey.list(params),
      queryFn: () => productTagApi.getAll(params),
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
  })
}
