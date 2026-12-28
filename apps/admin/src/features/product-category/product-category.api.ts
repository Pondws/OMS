import { apiClient } from "@/lib/api-client"
import { ListResponse, PaginationType } from "@/types/pagination-type"
import { GetSearchOptions } from "@/types/search-options-type"

import { ProductCategoryType } from "./product-category.types"

const PREFIX_PRODUCT_CATEGORY = "/product-categories"

type ItemResponse = { data: ProductCategoryType.ProductCategory }
type OptionsResponse = { data: { value: string; label: string }[] }

export const productCategoryApi = {
  getAll: async (params?: PaginationType) => {
    const res = await apiClient.get<ListResponse<ProductCategoryType.ProductCategory>>(
      PREFIX_PRODUCT_CATEGORY,
      { params },
    )
    return res.data
  },
  getById: async (id: string) => {
    const res = await apiClient.get<ItemResponse>(`${PREFIX_PRODUCT_CATEGORY}/${id}`)
    return res.data.data
  },
  getOptions: async (query: GetSearchOptions) => {
    const res = await apiClient.get<OptionsResponse>(`${PREFIX_PRODUCT_CATEGORY}/options`, {
      params: query,
    })
    return res.data.data
  },
  create: async (data: ProductCategoryType.ProductCategoryForm) => {
    const res = await apiClient.post<ItemResponse>(PREFIX_PRODUCT_CATEGORY, data)
    return res.data.data
  },
  update: async (id: string, data: ProductCategoryType.ProductCategoryForm) => {
    const res = await apiClient.put<ItemResponse>(`${PREFIX_PRODUCT_CATEGORY}/${id}`, data)
    return res.data.data
  },
  deleteById: async (id: string) => {
    await apiClient.delete(`${PREFIX_PRODUCT_CATEGORY}/${id}`)
  },
}
