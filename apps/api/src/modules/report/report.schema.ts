import { z } from "zod"

import { checkDateRange } from "../../shared/schemas/list-query"
import { thaiDaySchema } from "../../shared/schemas/thai-day"
import { addDays } from "../../utils/thai-day"

const MAX_DAYS = 366

export const reportSchema = {
  range: z
    .object({ startDate: thaiDaySchema, endDate: thaiDaySchema })
    .superRefine(checkDateRange)
    .refine(({ startDate, endDate }) => endDate < addDays(startDate, MAX_DAYS), {
      path: ["endDate"],
      message: `เลือกได้ไม่เกิน ${MAX_DAYS} วัน`,
      // วันที่ผิดรูปแบบยังเป็นข้อความ จึงนับจำนวนวันไม่ได้
      when: ({ issues }) => issues.length === 0,
    }),
}

export type GetReport = z.infer<typeof reportSchema.range>
