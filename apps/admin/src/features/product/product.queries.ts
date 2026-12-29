import {
  queryOptions,
  skipToken,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

import { INVENTORY } from "@/features/inventory"
import { PRODUCT_CATEGORY } from "@/features/product-category"
import { PRODUCT_TAG } from "@/features/product-tag"
import { VARIANT_ATTRIBUTE } from "@/features/variant-attribute"

import { productApi } from "./product.api"
import { PRODUCT } from "./product.const"
import { toFormValues } from "./product.mapper"
import type { ProductType } from "./product.types"

export const productQueries = {
  list: (params: ProductType.ListParams) =>
    queryOptions({
      queryKey: PRODUCT.queryKey.list(params),
      queryFn: () => productApi.getAll(params),
    }),
  detail: (id?: string) =>
    queryOptions({
      queryKey: PRODUCT.queryKey.detail(id ?? ""),
      queryFn: id ? async () => toFormValues(await productApi.getById(id)) : skipToken,
    }),
}

/** รายการเหล่านี้แสดงสินค้าหรือจำนวนสินค้า ต้องเรียกทุกครั้งที่สินค้าเปลี่ยน */
export const invalidateProductLists = (queryClient: QueryClient) =>
  Promise.all(
    [
      PRODUCT.queryKey.lists,
      PRODUCT_CATEGORY.queryKey.lists,
      PRODUCT_TAG.queryKey.lists,
      VARIANT_ATTRIBUTE.queryKey.lists,
      INVENTORY.queryKey.all,
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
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
        invalidateProductLists(queryClient),
      ]),
    // API อาจบันทึกไปแล้วแม้จะหมดเวลา
    onError: () => {
      void invalidateProductLists(queryClient)
    },
  })
}
