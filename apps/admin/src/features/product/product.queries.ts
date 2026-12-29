import {
  mutationOptions,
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
import type { Status } from "@/types/status-type"

import { productApi } from "./product.api"
import { PRODUCT } from "./product.const"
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
      queryFn: id ? () => productApi.getById(id) : skipToken,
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
    // API อาจบันทึกไปแล้วแม้จะหมดเวลา ไม่ล้าง detail เพราะค่าที่กรอกในฟอร์มยังต้องอยู่
    onError: () => {
      void invalidateProductLists(queryClient)
    },
  })
}

/** ลบ detail ออก เพราะ updatedAt เปลี่ยนแล้ว ฟอร์มที่เปิดจาก cache เก่าจะบันทึกไม่ได้ */
const refreshProduct = (queryClient: QueryClient, id: string) => {
  queryClient.removeQueries({ queryKey: PRODUCT.queryKey.detail(id) })
  return invalidateProductLists(queryClient)
}

export const setProductStatusMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: ({ id, status }: { id: string; status: Status }) =>
      productApi.updateStatus(id, status),
    onSuccess: (_data, { id }) => refreshProduct(queryClient, id),
    // ข้อมูลในตารางอาจเก่า หรือ API อาจทำไปแล้วแม้จะหมดเวลา
    onError: (_error, { id }) => {
      void refreshProduct(queryClient, id)
    },
  })

export const deleteProductMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: ({ id }: { id: string; detach: boolean }) => productApi.deleteById(id),
    onSuccess: (_data, { id }) => refreshProduct(queryClient, id),
    onError: (_error, { id }) => {
      void refreshProduct(queryClient, id)
    },
  })

export const useSetProductStatus = () => useMutation(setProductStatusMutation(useQueryClient()))

export const useDeleteProduct = () => useMutation(deleteProductMutation(useQueryClient()))
