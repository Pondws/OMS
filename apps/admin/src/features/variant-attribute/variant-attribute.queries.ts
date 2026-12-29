import {
  mutationOptions,
  queryOptions,
  skipToken,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

import { MASTER_DATA_STALE_TIME } from "@/lib/stale-time"
import type { PaginationType } from "@/types/pagination-type"
import type { Status } from "@/types/status-type"

import { variantAttributeApi } from "./variant-attribute.api"
import { VARIANT_ATTRIBUTE } from "./variant-attribute.const"
import type { VariantAttributeType } from "./variant-attribute.types"

export const variantAttributeQueries = {
  list: (params: PaginationType) =>
    queryOptions({
      queryKey: VARIANT_ATTRIBUTE.queryKey.list(params),
      queryFn: () => variantAttributeApi.getAll(params),
      staleTime: MASTER_DATA_STALE_TIME,
    }),
  detail: (id?: string) =>
    queryOptions({
      queryKey: VARIANT_ATTRIBUTE.queryKey.detail(id ?? ""),
      queryFn: id ? () => variantAttributeApi.getById(id) : skipToken,
    }),
}

/** มี id = แก้ไข ไม่มี = สร้าง */
export function useSaveVariantAttribute(id?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: VariantAttributeType.VariantAttributeForm) =>
      id ? variantAttributeApi.update(id, data) : variantAttributeApi.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: VARIANT_ATTRIBUTE.queryKey.all }),
    // API อาจบันทึกไปแล้วแม้จะหมดเวลา ไม่ล้าง detail เพราะจะไปทับฟอร์มที่กำลังกรอก
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: VARIANT_ATTRIBUTE.queryKey.lists })
    },
  })
}

export const setVariantAttributeStatusMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: ({ id, status }: { id: string; status: Status }) =>
      variantAttributeApi.updateStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: VARIANT_ATTRIBUTE.queryKey.all }),
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: VARIANT_ATTRIBUTE.queryKey.lists })
    },
  })

export const deleteVariantAttributeMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: ({ id }: { id: string; detach: boolean }) => variantAttributeApi.deleteById(id),
    onSuccess: (_data, { id }) => {
      queryClient.removeQueries({ queryKey: VARIANT_ATTRIBUTE.queryKey.detail(id) })
      return queryClient.invalidateQueries({ queryKey: VARIANT_ATTRIBUTE.queryKey.lists })
    },
    // จำนวนสินค้าในตารางอาจเก่า หรือ API อาจลบไปแล้วแม้จะหมดเวลา
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: VARIANT_ATTRIBUTE.queryKey.lists })
    },
  })

export function useSetVariantAttributeStatus() {
  return useMutation(setVariantAttributeStatusMutation(useQueryClient()))
}

export function useDeleteVariantAttribute() {
  return useMutation(deleteVariantAttributeMutation(useQueryClient()))
}
