import { apiClient } from "@/lib/api-client"
import { toQueryParams } from "@/lib/list-sort"
import type { MoveDirection } from "@/types/move-direction-type"
import { ListResponse } from "@/types/pagination-type"
import { GetSearchOptions } from "@/types/search-options-type"
import type { Status } from "@/types/status-type"

import { ProductCategoryType } from "./product-category.types"

const PREFIX_PRODUCT_CATEGORY = "/product-categories"

type ItemResponse = { data: ProductCategoryType.ProductCategory }
type OptionsResponse = { data: ProductCategoryType.CategoryOption[] }

export const productCategoryApi = {
  getAll: async (params: ProductCategoryType.ListParams = {}) => {
    const res = await apiClient.get<ListResponse<ProductCategoryType.ListItem>>(
      PREFIX_PRODUCT_CATEGORY,
      { params: toQueryParams(params) },
    )
    return res.data
  },
  getById: async (id: string) => {
    const res = await apiClient.get<ItemResponse>(`${PREFIX_PRODUCT_CATEGORY}/${id}`)
    return res.data.data
  },
  /** includeInactive ใช้กับตัวกรองเท่านั้น เพราะหมวดที่ปิดเลือกให้สินค้าไม่ได้ */
  getOptions: async (query: GetSearchOptions & { includeInactive?: boolean }) => {
    const res = await apiClient.get<OptionsResponse>(`${PREFIX_PRODUCT_CATEGORY}/options`, {
      params: query,
    })
    return res.data.data
  },
  getParentOptions: async (query: GetSearchOptions) => {
    const res = await apiClient.get<OptionsResponse>(`${PREFIX_PRODUCT_CATEGORY}/parent-options`, {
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
  updateStatus: async (id: string, status: Status) => {
    const res = await apiClient.patch<ItemResponse>(`${PREFIX_PRODUCT_CATEGORY}/${id}/status`, {
      status,
    })
    return res.data.data
  },
  move: async (id: string, direction: MoveDirection) => {
    const res = await apiClient.patch<ItemResponse>(`${PREFIX_PRODUCT_CATEGORY}/${id}/move`, {
      direction,
    })
    return res.data.data
  },
  /** moveTo = ย้ายสินค้าทั้งหมดไปหมวดนี้ก่อนลบ */
  deleteById: async (id: string, moveTo?: string) => {
    await apiClient.delete(`${PREFIX_PRODUCT_CATEGORY}/${id}`, { params: { moveTo } })
  },
}
