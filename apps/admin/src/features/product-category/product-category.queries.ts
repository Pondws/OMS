import { queryOptions, skipToken, useMutation, useQueryClient } from "@tanstack/react-query"

import { MASTER_DATA_STALE_TIME } from "@/lib/stale-time"
import { uploadImageApi } from "@/lib/upload-image-api"
import type { MoveDirection } from "@/types/move-direction-type"
import type { PaginationType } from "@/types/pagination-type"
import type { Status } from "@/types/status-type"

import { productCategoryApi } from "./product-category.api"
import { PRODUCT_CATEGORY } from "./product-category.const"
import { toPayload } from "./product-category.mapper"
import type { ProductCategoryFormValues } from "./product-category.schema"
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
    mutationFn: (values: ProductCategoryFormValues) =>
      id
        ? productCategoryApi.update(id, toPayload(values))
        : productCategoryApi.create(toPayload(values)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCT_CATEGORY.queryKey.all }),
    // API อาจบันทึกไปแล้วแม้จะหมดเวลา ไม่ล้าง detail เพราะจะไปทับฟอร์มที่กำลังกรอก
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCT_CATEGORY.queryKey.lists })
    },
  })
}

export function useUploadProductCategoryImage() {
  return useMutation({
    mutationFn: async (file: File): Promise<ProductCategoryType.Image> => {
      const [image] = await uploadImageApi("product-categories", [file])
      return image
    },
  })
}

export function useSetProductCategoryStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: Status }) =>
      productCategoryApi.updateStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCT_CATEGORY.queryKey.all }),
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCT_CATEGORY.queryKey.lists })
    },
  })
}

export function useMoveProductCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, direction }: { id: string; direction: MoveDirection }) =>
      productCategoryApi.move(id, direction),
    // ลำดับในตารางอาจเก่า หรือ API อาจย้ายไปแล้วแม้จะหมดเวลา
    onSettled: () => queryClient.invalidateQueries({ queryKey: PRODUCT_CATEGORY.queryKey.lists }),
  })
}

export function useDeleteProductCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id }: { id: string; detach: boolean }) => productCategoryApi.deleteById(id),
    onSuccess: (_data, { id }) => {
      queryClient.removeQueries({ queryKey: PRODUCT_CATEGORY.queryKey.detail(id) })
      return queryClient.invalidateQueries({ queryKey: PRODUCT_CATEGORY.queryKey.lists })
    },
    // จำนวนสินค้าในตารางอาจเก่า หรือ API อาจลบไปแล้วแม้จะหมดเวลา
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCT_CATEGORY.queryKey.lists })
    },
  })
}
