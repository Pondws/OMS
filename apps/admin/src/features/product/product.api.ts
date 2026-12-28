import { apiClient } from "@/lib/api-client"

import { ProductType } from "./product.types"

const PREFIX_PRODUCT = "/products"

export const productApi = {
  create: async (data: ProductType.ProductForm) => {
    const res = await apiClient.post(PREFIX_PRODUCT, data)
    return res.data.data
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_PRODUCT}/${id}`)
    return res.data.data
  },
  update: async (id: string, data: ProductType.ProductForm) => {
    const res = await apiClient.put(`${PREFIX_PRODUCT}/${id}`, data)
    return res.data.data
  },
}
