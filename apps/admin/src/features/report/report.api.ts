import { apiClient } from "@/lib/api-client"

import { reportResponse as response } from "./report.response"
import type { ReportType } from "./report.types"

export const reportApi = {
  getSales: async (params: ReportType.Range) => {
    const res = await apiClient.get("/reports/sales", { params })
    return response.sales.parse(res.data).data
  },

  getPayments: async (params: ReportType.Range) => {
    const res = await apiClient.get("/reports/payments", { params })
    return response.payments.parse(res.data).data
  },
}
