import { apiClient } from "@/lib/api-client"
import { ListResponse, PaginationType } from "@/types/pagination-type"
import { GetSearchOptions } from "@/types/search-options-type"

import { ProductTagType } from "./product-tag.types"

const PREFIX_PRODUCT_TAG = "/product-tags"

type ItemResponse = { data: ProductTagType.ProductTag }
type OptionsResponse = { data: { value: string; label: string }[] }

export const productTagApi = {
  getAll: async (params?: PaginationType) => {
    const res = await apiClient.get<ListResponse<ProductTagType.ProductTag>>(PREFIX_PRODUCT_TAG, {
      params,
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
  deleteById: async (id: string) => {
    await apiClient.delete(`${PREFIX_PRODUCT_TAG}/${id}`)
  },
}
