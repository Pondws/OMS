import { z } from "zod"

export const productionSchema = {
  get: z.object({
    view: z.enum(["today", "week", "all"]).default("today"),
    customOnly: z.stringbool().default(false),
  }),
  changeStatus: z.strictObject({
    /** สถานะและเวอร์ชันที่หน้าเว็บแสดงอยู่ */
    from: z.enum(["CONFIRMED", "IN_PRODUCTION"]),
    updatedAt: z.iso.datetime().transform((value) => new Date(value)),
    to: z.enum(["IN_PRODUCTION", "READY"]),
  }),
}

export type GetProductionOrders = z.infer<typeof productionSchema.get>
