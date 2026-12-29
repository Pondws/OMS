import { apiClient } from "@/lib/api-client"
import { ListResponse, PaginationType } from "@/types/pagination-type"
import { GetSearchOptions } from "@/types/search-options-type"

import { VariantAttributeType } from "./variant-attribute.types"

const PREFIX_VARIANT_ATTRIBUTE = "/variant-attributes"

export const variantAttributeApi = {
  getAll: async (params?: PaginationType): Promise<ListResponse<VariantAttributeType.ListItem>> => {
    const res = await apiClient.get(PREFIX_VARIANT_ATTRIBUTE, {
      params,
    })
    return res.data
  },
  create: async (data: VariantAttributeType.VariantAttributeForm) => {
    const res = await apiClient.post(PREFIX_VARIANT_ATTRIBUTE, data)
    return res.data.data
  },
  getById: async (id: string): Promise<VariantAttributeType.VariantAttributeDetail> => {
    const res = await apiClient.get(`${PREFIX_VARIANT_ATTRIBUTE}/${id}`)
    return res.data.data
  },
  update: async (id: string, data: VariantAttributeType.VariantAttributeForm) => {
    const res = await apiClient.put(`${PREFIX_VARIANT_ATTRIBUTE}/${id}`, data)
    return res.data.data
  },
  getOptions: async (query: GetSearchOptions) => {
    const res = await apiClient.get(`${PREFIX_VARIANT_ATTRIBUTE}/options`, { params: query })
    return res.data.data
  },
}
