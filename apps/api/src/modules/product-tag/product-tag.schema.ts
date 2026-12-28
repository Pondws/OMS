import { z } from "zod"

import { listQuerySchema } from "../../shared/schemas/list-query"

export const productTagSchema = {
  create: z.object({
    name: z.string().trim().min(1).max(100),
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  }),
  update: z.object({
    name: z.string().trim().min(1).max(100),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  }),
  get: listQuerySchema.pick({ page: true, limit: true }),
}

export type CreateProductTag = z.infer<typeof productTagSchema.create>
export type UpdateProductTag = z.infer<typeof productTagSchema.update>
export type GetProductTag = z.infer<typeof productTagSchema.get>
