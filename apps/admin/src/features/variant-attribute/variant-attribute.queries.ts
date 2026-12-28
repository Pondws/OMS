import { queryOptions, skipToken, useMutation, useQueryClient } from "@tanstack/react-query"

import type { PaginationType } from "@/types/pagination-type"

import { variantAttributeApi } from "./variant-attribute.api"
import { VARIANT_ATTRIBUTE } from "./variant-attribute.const"
import type { VariantAttributeType } from "./variant-attribute.types"

export const variantAttributeQueries = {
  list: (params: PaginationType) =>
    queryOptions({
      queryKey: VARIANT_ATTRIBUTE.queryKey.list(params),
      queryFn: () => variantAttributeApi.getAll(params),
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
  })
}
