import { axios } from "@/lib/axios"
import { ListResponse, PaginationType } from "@/types/pagination-type"
import { GetSearchOptions } from "@/types/search-options-type"

import { VariantAttributeType } from "./variant-attribute.types"

const PREFIX_VARIANT_ATTRIBUTE = "/variant-attributes"

export const variantAttributeApi = {
  getAll: async (
    params?: PaginationType,
  ): Promise<ListResponse<VariantAttributeType.VariantAttribute>> => {
    const res = await axios.get(PREFIX_VARIANT_ATTRIBUTE, {
      params,
    })
    return res.data
  },
  create: async (data: VariantAttributeType.VariantAttributeForm) => {
    const res = await axios.post(PREFIX_VARIANT_ATTRIBUTE, data)
    return res.data.data
  },
  getByID: async (id: string) => {
    const res = await axios.get(`${PREFIX_VARIANT_ATTRIBUTE}/${id}`)
    return res.data.data
  },
  update: async (id: string, data: VariantAttributeType.VariantAttributeForm) => {
    const res = await axios.put(`${PREFIX_VARIANT_ATTRIBUTE}/${id}`, data)
    return res.data.data
  },
  delete: async (id: string) => {
    await axios.delete(`${PREFIX_VARIANT_ATTRIBUTE}/${id}`)
  },
  getOptions: async (query: GetSearchOptions) => {
    const res = await axios.get(`${PREFIX_VARIANT_ATTRIBUTE}/options`, { params: query })
    return res.data.data
  },
}
