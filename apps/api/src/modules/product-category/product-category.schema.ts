import { z } from "zod"

import { checkDateRange, listQuerySchema } from "../../shared/schemas/list-query"
import { requiredTextSchema, textSchema } from "../../shared/schemas/text"

export const productCategorySchema = {
  create: z.strictObject({
    name: requiredTextSchema().max(100),
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  }),
  update: z.strictObject({
    name: requiredTextSchema().max(100),
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  }),
  get: listQuerySchema
    .extend({
      name: textSchema().optional(),
      status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    })
    .superRefine(checkDateRange),
}

export type CreateProductCategory = z.infer<typeof productCategorySchema.create>
export type UpdateProductCategory = z.infer<typeof productCategorySchema.update>
export type GetProductCategory = z.infer<typeof productCategorySchema.get>
