import { apiClient } from "@/lib/api-client"

import { productionResponse as response } from "./production.response"
import type { ProductionType } from "./production.types"

const PREFIX_PRODUCTION = "/production/orders"

export const productionApi = {
  getAll: async (params: ProductionType.ListParams) => {
    const res = await apiClient.get(PREFIX_PRODUCTION, { params })
    return response.list.parse(res.data)
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`${PREFIX_PRODUCTION}/${id}`)
    return response.ticket.parse(res.data).data
  },
  /** ส่งเนื้อหาเดิมซ้ำได้ ถ้าครั้งก่อนสำเร็จแล้วได้สถานะตอนนี้กลับมาโดยไม่ตัดสต็อกอีก */
  changeStatus: async (id: string, body: ProductionType.StatusBody) => {
    const res = await apiClient.post(`${PREFIX_PRODUCTION}/${id}/status`, body)
    return response.changed.parse(res.data).data
  },
}
