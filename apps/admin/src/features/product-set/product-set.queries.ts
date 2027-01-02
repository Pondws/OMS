import {
  mutationOptions,
  queryOptions,
  skipToken,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

import { uploadImageApi } from "@/lib/upload-image-api"
import type { Status } from "@/types/status-type"

import { productSetApi } from "./product-set.api"
import { PRODUCT_SET } from "./product-set.const"
import type { ProductSetType } from "./product-set.types"

export const productSetQueries = {
  list: (params: ProductSetType.ListParams) =>
    queryOptions({
      queryKey: PRODUCT_SET.queryKey.list(params),
      queryFn: () => productSetApi.getAll(params),
    }),
  detail: (id?: string) =>
    queryOptions({
      queryKey: PRODUCT_SET.queryKey.detail(id ?? ""),
      queryFn: id ? () => productSetApi.getById(id) : skipToken,
    }),
}

const invalidateLists = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: PRODUCT_SET.queryKey.lists })

export const saveProductSetMutation = (queryClient: QueryClient, id?: string) =>
  mutationOptions({
    mutationFn: (data: ProductSetType.ProductSetForm) =>
      id ? productSetApi.update(id, data) : productSetApi.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCT_SET.queryKey.all }),
    // API อาจบันทึกไปแล้วแม้จะหมดเวลา ไม่ล้าง detail เพราะค่าที่กรอกในฟอร์มยังต้องอยู่
    onError: () => {
      void invalidateLists(queryClient)
    },
  })

/** ลบ detail ออก เพราะ updatedAt เปลี่ยนแล้ว ฟอร์มที่เปิดจาก cache เก่าจะบันทึกไม่ได้ */
const refreshProductSet = (queryClient: QueryClient, id: string) => {
  queryClient.removeQueries({ queryKey: PRODUCT_SET.queryKey.detail(id) })
  return invalidateLists(queryClient)
}

export const setProductSetStatusMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: ({ id, status }: { id: string; status: Status }) =>
      productSetApi.updateStatus(id, status),
    onSuccess: (_data, { id }) => refreshProductSet(queryClient, id),
    // ข้อมูลในการ์ดอาจเก่า หรือ API อาจทำไปแล้วแม้จะหมดเวลา
    onError: (_error, { id }) => {
      void refreshProductSet(queryClient, id)
    },
  })

export const deleteProductSetMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: ({ id }: { id: string; detach: boolean }) => productSetApi.deleteById(id),
    onSuccess: (_data, { id }) => refreshProductSet(queryClient, id),
    onError: (_error, { id }) => {
      void refreshProductSet(queryClient, id)
    },
  })

export const useSaveProductSet = (id?: string) =>
  useMutation(saveProductSetMutation(useQueryClient(), id))

export const useSetProductSetStatus = () =>
  useMutation(setProductSetStatusMutation(useQueryClient()))

export const useDeleteProductSet = () => useMutation(deleteProductSetMutation(useQueryClient()))

export const useUploadProductSetImage = () =>
  useMutation({
    mutationFn: async (file: File): Promise<NonNullable<ProductSetType.ProductSet["image"]>> => {
      const [image] = await uploadImageApi("product-sets", [file])
      return image
    },
  })
