import { z } from "zod"

import { listQuerySchema } from "../../shared/schemas/list-query"

export const productCategorySchema = {
  create: z.object({
    name: z.string().trim().min(1).max(100),
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  }),
  update: z.object({
    name: z.string().trim().min(1).max(100),
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  }),
  get: listQuerySchema.extend({
    name: z.string().optional(),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  }),
}

export type CreateProductCategory = z.infer<typeof productCategorySchema.create>
export type UpdateProductCategory = z.infer<typeof productCategorySchema.update>
export type GetProductCategory = z.infer<typeof productCategorySchema.get>
