import {
  queryOptions,
  skipToken,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

import { PRODUCT_CATEGORY } from "@/features/product-category"
import { PRODUCT_TAG } from "@/features/product-tag"
import { VARIANT_ATTRIBUTE } from "@/features/variant-attribute"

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

/** รายการเหล่านี้แสดงจำนวนสินค้า ต้องเรียกทุกครั้งที่สินค้าเปลี่ยน */
export const invalidateProductCounts = (queryClient: QueryClient) =>
  Promise.all(
    [PRODUCT_CATEGORY, PRODUCT_TAG, VARIANT_ATTRIBUTE].map(({ queryKey }) =>
      queryClient.invalidateQueries({ queryKey: queryKey.lists }),
    ),
  )

/** มี id = แก้ไข ไม่มี = สร้าง */
export function useSaveProduct(id?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: ProductType.ProductForm) =>
      id ? productApi.update(id, data) : productApi.create(data),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: PRODUCT.queryKey.all }),
        invalidateProductCounts(queryClient),
      ]),
    // API อาจบันทึกไปแล้วแม้จะหมดเวลา
    onError: () => {
      void invalidateProductCounts(queryClient)
    },
  })
}
