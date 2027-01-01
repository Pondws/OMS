import { apiClient } from "@/lib/api-client"
import { toQueryParams } from "@/lib/list-sort"

import { inventoryResponse as response } from "./inventory.response"
import { InventoryType } from "./inventory.types"

const PREFIX_INVENTORY = "/inventory"

export const inventoryApi = {
  getAll: async (params: InventoryType.ListParams = {}) => {
    const res = await apiClient.get(PREFIX_INVENTORY, { params: toQueryParams(params) })
    return response.list.parse(res.data)
  },
  getCounts: async () => {
    const res = await apiClient.get(`${PREFIX_INVENTORY}/counts`)
    return response.counts.parse(res.data).data
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_INVENTORY}/${id}`)
    return response.detail.parse(res.data).data
  },
  getMovements: async (params: InventoryType.MovementParams) => {
    const res = await apiClient.get(`${PREFIX_INVENTORY}/movements`, {
      params: toQueryParams(params),
    })
    return response.movements.parse(res.data)
  },
  adjust: async (body: InventoryType.AdjustBody) => {
    const res = await apiClient.post(`${PREFIX_INVENTORY}/adjustments`, body)
    return response.adjust.parse(res.data).data
  },
}
