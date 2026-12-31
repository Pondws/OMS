import { apiClient } from "@/lib/api-client"
import { toQueryParams } from "@/lib/list-sort"
import type { Status } from "@/types/status-type"

import { productResponse as response } from "./product.response"
import { ProductType } from "./product.types"

const PREFIX_PRODUCT = "/products"

export const productApi = {
  getAll: async (params: ProductType.ListParams) => {
    const res = await apiClient.get(PREFIX_PRODUCT, { params: toQueryParams(params) })
    return response.list.parse(res.data)
  },
  create: async (data: ProductType.ProductForm) => {
    const res = await apiClient.post(PREFIX_PRODUCT, data)
    return res.data.data
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_PRODUCT}/${id}`)
    return response.detail.parse(res.data).data
  },
  update: async (id: string, data: ProductType.ProductForm) => {
    const res = await apiClient.put(`${PREFIX_PRODUCT}/${id}`, data)
    return res.data.data
  },
  updateStatus: async (id: string, status: Status) => {
    const res = await apiClient.patch(`${PREFIX_PRODUCT}/${id}/status`, { status })
    return res.data.data
  },
  deleteById: async (id: string) => {
    await apiClient.delete(`${PREFIX_PRODUCT}/${id}`)
  },
}
