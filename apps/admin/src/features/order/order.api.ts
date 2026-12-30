import { apiClient } from "@/lib/api-client"

import { orderResponse as response } from "./order.response"
import type { OrderNoteValues } from "./order.schema"
import type { OrderType } from "./order.types"

const PREFIX_ORDER = "/orders"

export const orderApi = {
  getAll: async (params: OrderType.ListParams) => {
    const res = await apiClient.get(PREFIX_ORDER, { params })
    return response.list.parse(res.data)
  },
  getCounts: async () => {
    const res = await apiClient.get(`${PREFIX_ORDER}/counts`)
    return response.counts.parse(res.data).data
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_ORDER}/${id}`)
    return response.detail.parse(res.data).data
  },
  addNote: async (id: string, body: OrderNoteValues) => {
    const res = await apiClient.post(`${PREFIX_ORDER}/${id}/notes`, body)
    return response.activity.parse(res.data).data
  },
}
