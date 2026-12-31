import { apiClient } from "@/lib/api-client"
import { toQueryParams } from "@/lib/list-sort"
import { ListResponse } from "@/types/pagination-type"
import { GetSearchOptions } from "@/types/search-options-type"
import type { Status } from "@/types/status-type"

import { ProductTagType } from "./product-tag.types"

const PREFIX_PRODUCT_TAG = "/product-tags"

type ItemResponse = { data: ProductTagType.ProductTag }
type OptionsResponse = { data: { value: string; label: string }[] }

export const productTagApi = {
  getAll: async (params: ProductTagType.ListParams = {}) => {
    const res = await apiClient.get<ListResponse<ProductTagType.ListItem>>(PREFIX_PRODUCT_TAG, {
      params: toQueryParams(params),
    })
    return res.data
  },
  getById: async (id: string) => {
    const res = await apiClient.get<ItemResponse>(`${PREFIX_PRODUCT_TAG}/${id}`)
    return res.data.data
  },
  getOptions: async (query: GetSearchOptions) => {
    const res = await apiClient.get<OptionsResponse>(`${PREFIX_PRODUCT_TAG}/options`, {
      params: query,
    })
    return res.data.data
  },
  create: async (data: ProductTagType.ProductTagForm) => {
    const res = await apiClient.post<ItemResponse>(PREFIX_PRODUCT_TAG, data)
    return res.data.data
  },
  update: async (id: string, data: ProductTagType.ProductTagForm) => {
    const res = await apiClient.put<ItemResponse>(`${PREFIX_PRODUCT_TAG}/${id}`, data)
    return res.data.data
  },
  updateStatus: async (id: string, status: Status) => {
    const res = await apiClient.patch<ItemResponse>(`${PREFIX_PRODUCT_TAG}/${id}/status`, {
      status,
    })
    return res.data.data
  },
  /** detach = ยอมให้แท็กหลุดจากสินค้าที่ใช้อยู่ ถ้าไม่ยอมและมีสินค้าใช้ API จะตอบ 409 */
  deleteById: async (id: string, detach: boolean) => {
    await apiClient.delete(`${PREFIX_PRODUCT_TAG}/${id}`, { params: { detach } })
  },
}
