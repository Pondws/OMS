import { queryOptions, skipToken, useMutation, useQueryClient } from "@tanstack/react-query"

import { productApi } from "./product.api"
import { PRODUCT } from "./product.const"
import { toFormValues } from "./product.mapper"
import type { ProductType } from "./product.types"

export const productQueries = {
  detail: (id?: string) =>
    queryOptions({
      queryKey: PRODUCT.queryKey.detail(id ?? ""),
      queryFn: id ? async () => toFormValues(await productApi.getById(id)) : skipToken,
    }),
}

/** มี id = แก้ไข ไม่มี = สร้าง */
export function useSaveProduct(id?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: ProductType.ProductForm) =>
      id ? productApi.update(id, data) : productApi.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCT.queryKey.all }),
  })
}
