import { z } from "zod"

import { listQuerySchema } from "../../shared/schemas/list-query"
import { multilineTextSchema } from "../../shared/schemas/text"

export const LOW_STOCK_THRESHOLD = 5
export const MAX_STOCK_QUANTITY = 1_000_000
export const STOCK_STATUSES = ["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK"] as const

export const getInventoryQuerySchema = listQuerySchema.pick({ page: true, limit: true }).extend({
  categoryId: z.uuid().optional(),
  stockStatus: z.enum(STOCK_STATUSES).optional(),
})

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
export type AdjustStock = z.infer<typeof adjustmentStock>
