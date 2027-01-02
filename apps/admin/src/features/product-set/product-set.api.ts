import { apiClient } from "@/lib/api-client"
import { toQueryParams } from "@/lib/list-sort"
import type { Status } from "@/types/status-type"

import { productSetResponse as response } from "./product-set.response"
import type { ProductSetType } from "./product-set.types"

const PREFIX_PRODUCT_SET = "/product-sets"

export const productSetApi = {
  getAll: async (params: ProductSetType.ListParams) => {
    const res = await apiClient.get(PREFIX_PRODUCT_SET, { params: toQueryParams(params) })
    return response.list.parse(res.data)
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_PRODUCT_SET}/${id}`)
    return response.detail.parse(res.data).data
  },
  create: async (data: ProductSetType.ProductSetForm) => {
    const res = await apiClient.post(PREFIX_PRODUCT_SET, data)
    return response.detail.parse(res.data).data
  },
  update: async (id: string, data: ProductSetType.ProductSetForm) => {
    const res = await apiClient.put(`${PREFIX_PRODUCT_SET}/${id}`, data)
    return response.detail.parse(res.data).data
  },
  updateStatus: async (id: string, status: Status) => {
    const res = await apiClient.patch(`${PREFIX_PRODUCT_SET}/${id}/status`, { status })
    return response.detail.parse(res.data).data
  },
  deleteById: async (id: string) => {
    await apiClient.delete(`${PREFIX_PRODUCT_SET}/${id}`)
  },
}
