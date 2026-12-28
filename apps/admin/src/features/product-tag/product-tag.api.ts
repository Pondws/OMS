import { GetSearchOptions } from "@/types/search-options-type"
import { PaginationType } from "@/types/pagination-type"
import { ProductTagType } from "./product-tag.types"
import { axios } from "@/lib/axios"

const PREFIX_PRODUCT_TAG = "/product-tags"

export const productTagApi = {
  getAll: async (params?: PaginationType) => {
    const res = await axios.get(PREFIX_PRODUCT_TAG, {
      params,
    })
    return res.data
  },
  create: async (data: ProductTagType.ProductTagForm) => {
    const res = await axios.post(PREFIX_PRODUCT_TAG, data)
    return res.data.data
  },
  getByID: async (id: string) => {
    const res = await axios.get(`${PREFIX_PRODUCT_TAG}/${id}`)
    return res.data.data
  },
  getOptions: async (query: GetSearchOptions) => {
    const res = await axios.get(`${PREFIX_PRODUCT_TAG}/options`, {
      params: query,
    })
    return res.data.data
  },
  update: async (id: string, data: ProductTagType.ProductTagForm) => {
    const res = await axios.put(`${PREFIX_PRODUCT_TAG}/${id}`, data)
    return res.data.data
  },
  deleteByID: async (id: string) => {
    await axios.delete(`${PREFIX_PRODUCT_TAG}/${id}`)
  },
}
