import { z } from "zod"

const MAX_PAGE = 1_000_000

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),

  dateType: z.enum(["createdAt", "updatedAt"]).default("createdAt"),

  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
})

export const checkDateRange = (
  { startDate, endDate }: { startDate?: Date; endDate?: Date },
  ctx: z.RefinementCtx,
) => {
  const issue = (path: string, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message })

  if (startDate && !endDate) issue("endDate", "ต้องส่งวันที่สิ้นสุดด้วย")
  if (endDate && !startDate) issue("startDate", "ต้องส่งวันที่เริ่มด้วย")
  if (startDate && endDate && startDate > endDate) {
    issue("startDate", "วันที่เริ่มต้องไม่หลังวันที่สิ้นสุด")
  }
}

export type ListQuery = z.infer<typeof listQuerySchema>
