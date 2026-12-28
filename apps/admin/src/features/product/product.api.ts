import { axios } from "@/lib/axios"

import { ProductType } from "./product.types"

const PREFIX_PRODUCT = "/products"

export const productApi = {
  create: async (data: ProductType.ProductForm) => {
    const res = await axios.post(PREFIX_PRODUCT, data)
    return res.data.data
  },
  getByID: async (id: string) => {
    const res = await axios.get(`${PREFIX_PRODUCT}/${id}`)
    return res.data.data
  },
  update: async (id: string, data: ProductType.ProductForm) => {
    const res = await axios.put(`${PREFIX_PRODUCT}/${id}`, data)
    return res.data.data
  },
}
