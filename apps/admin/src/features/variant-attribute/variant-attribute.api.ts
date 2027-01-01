import { apiClient } from "@/lib/api-client"
import { toQueryParams } from "@/lib/list-sort"
import { GetSearchOptions } from "@/types/search-options-type"
import type { Status } from "@/types/status-type"

import { variantAttributeResponse as response } from "./variant-attribute.response"
import { VariantAttributeType } from "./variant-attribute.types"

const PREFIX_VARIANT_ATTRIBUTE = "/variant-attributes"

export const variantAttributeApi = {
  getAll: async (params: VariantAttributeType.ListParams = {}) => {
    const res = await apiClient.get(PREFIX_VARIANT_ATTRIBUTE, {
      params: toQueryParams(params),
    })
    return response.list.parse(res.data)
  },
  create: async (data: VariantAttributeType.VariantAttributeForm) => {
    const res = await apiClient.post(PREFIX_VARIANT_ATTRIBUTE, data)
    return response.created.parse(res.data).data
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_VARIANT_ATTRIBUTE}/${id}`)
    return response.detail.parse(res.data).data
  },
  update: async (id: string, data: VariantAttributeType.VariantAttributeForm) => {
    const res = await apiClient.put(`${PREFIX_VARIANT_ATTRIBUTE}/${id}`, data)
    return response.detail.parse(res.data).data
  },
  updateStatus: async (id: string, status: Status) => {
    const res = await apiClient.patch(`${PREFIX_VARIANT_ATTRIBUTE}/${id}/status`, { status })
    return response.summary.parse(res.data).data
  },
  deleteById: async (id: string) => {
    await apiClient.delete(`${PREFIX_VARIANT_ATTRIBUTE}/${id}`)
  },
  getOptions: async (query: GetSearchOptions) => {
    const res = await apiClient.get(`${PREFIX_VARIANT_ATTRIBUTE}/options`, { params: query })
    return response.options.parse(res.data).data
  },
}
