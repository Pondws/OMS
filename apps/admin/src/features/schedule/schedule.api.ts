import { apiClient } from "@/lib/api-client"

import { scheduleResponse as response } from "./schedule.response"
import type { ScheduleType } from "./schedule.types"

export const scheduleApi = {
  getSchedule: async (params: ScheduleType.Params) => {
    const res = await apiClient.get("/orders/schedule", { params })
    return response.schedule.parse(res.data)
  },
}
