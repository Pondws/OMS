import { queryOptions } from "@tanstack/react-query"

import { ORDER } from "@/features/order"

import { scheduleApi } from "./schedule.api"
import type { ScheduleType } from "./schedule.types"

const REFETCH_MS = 30_000

export const scheduleQueries = {
  /** อยู่ใต้ key ของรายการออเดอร์ เพราะทุกอย่างที่ทำให้รายการเปลี่ยนทำให้ตารางเปลี่ยนด้วย */
  schedule: (params: ScheduleType.Params) =>
    queryOptions({
      queryKey: [...ORDER.queryKey.lists, "schedule", params] as const,
      queryFn: () => scheduleApi.getSchedule(params),
      refetchInterval: REFETCH_MS,
    }),
}
