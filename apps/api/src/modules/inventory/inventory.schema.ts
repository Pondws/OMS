import { z } from "zod"

import { StockMovementReason } from "../../../generated/prisma/client"
import { checkDateRange, listQuerySchema } from "../../shared/schemas/list-query"
import { sortQuery } from "../../shared/schemas/sort-query"
import { multilineTextSchema } from "../../shared/schemas/text"
import { thaiDaySchema } from "../../shared/schemas/thai-day"
import { inventorySort, movementSort } from "./inventory.sort"
import { STOCK_STATUSES } from "./stock-status"

export const MAX_STOCK_QUANTITY = 1_000_000

export const getInventoryQuerySchema = listQuerySchema
  .pick({ page: true, limit: true })
  .extend({
    categoryId: z.uuid().optional(),
    stockStatus: z.enum(STOCK_STATUSES).optional(),
  })
  .and(sortQuery(inventorySort))

export const getMovementsQuerySchema = listQuerySchema
  .pick({ page: true, limit: true })
  .extend({
    skuId: z.uuid().optional(),
    reason: z.enum(StockMovementReason).optional(),
    startDate: thaiDaySchema.optional(),
    endDate: thaiDaySchema.optional(),
  })
  .superRefine(checkDateRange)
  .and(sortQuery(movementSort))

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
