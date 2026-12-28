import { apiClient } from "@/lib/api-client"
import { ListResponse, PaginationType } from "@/types/pagination-type"

import { InventoryType } from "./inventory.types"

const PREFIX_INVENTORY = "/inventory"

export const inventoryApi = {
  getAll: async (params?: PaginationType): Promise<ListResponse<InventoryType.Item>> => {
    const res = await apiClient.get(PREFIX_INVENTORY, {
      params,
    })
    return res.data
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_INVENTORY}/${id}`)
    return res.data.data
  },
  adjust: async (body: InventoryType.AdjustBody): Promise<InventoryType.AdjustResult> => {
    const res = await apiClient.post(`${PREFIX_INVENTORY}/adjustments`, body)
    return res.data.data
  },
}
