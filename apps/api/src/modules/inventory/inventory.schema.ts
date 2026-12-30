import { z } from "zod"

import { StockMovementReason } from "../../../generated/prisma/client"
import { checkDateRange, listQuerySchema } from "../../shared/schemas/list-query"
import { multilineTextSchema } from "../../shared/schemas/text"

export const LOW_STOCK_THRESHOLD = 5
export const MAX_STOCK_QUANTITY = 1_000_000
export const STOCK_STATUSES = ["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK"] as const

export const getInventoryQuerySchema = listQuerySchema.pick({ page: true, limit: true }).extend({
  categoryId: z.uuid().optional(),
  stockStatus: z.enum(STOCK_STATUSES).optional(),
})

/** รับเฉพาะ YYYY-MM-DD แล้วคืน 00:00 ของวันนั้นตามเวลาไทย ไม่ขึ้นกับเขตเวลาของเซิร์ฟเวอร์หรือเบราว์เซอร์ */
const thaiDaySchema = z.iso
  .date()
  // ปีที่ไกลมาก เช่น 0001 หรือ 9999 ทำให้ PostgreSQL อ่านวันที่ไม่ได้และตอบ 500
  .refine((day) => day >= "2000-01-01" && day <= "2100-12-31", "วันที่ต้องอยู่ในปี 2000–2100")
  .transform((day) => new Date(`${day}T00:00:00+07:00`))

export const getMovementsQuerySchema = listQuerySchema
  .pick({ page: true, limit: true })
  .extend({
    skuId: z.uuid().optional(),
    reason: z.enum(StockMovementReason).optional(),
    startDate: thaiDaySchema.optional(),
    endDate: thaiDaySchema.optional(),
  })
  .superRefine(checkDateRange)

export const adjustmentStock = z
  .strictObject({
    skuId: z.uuid(),
    type: z.enum(["RESTOCK", "DAMAGED", "COUNT"]),
    quantity: z.number().int().min(0).max(MAX_STOCK_QUANTITY),
    note: multilineTextSchema().max(500).optional(),
  })
  .refine((v) => v.type === "COUNT" || v.quantity > 0, {
    path: ["quantity"],
    message: "จำนวนต้องมากกว่า 0",
  })

export type GetInventory = z.infer<typeof getInventoryQuerySchema>
export type GetMovements = z.infer<typeof getMovementsQuerySchema>
export type AdjustStock = z.infer<typeof adjustmentStock>
