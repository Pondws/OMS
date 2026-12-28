import { z } from "zod"
import { listQuerySchema } from "../../shard/schemas/list-query"

export const productVariantSchema = {
  create: z.object({
    name: z.string().trim().min(1).max(100),
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
    type: z.enum(["TEXT", "CIRCLE"]).default("TEXT"),
    options: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(100),
          colorHex: z.string().nullable(),
        }),
      )
      .min(1),
  }),
  get: listQuerySchema.extend({
    name: z.string().optional(),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  }),
  getOptions: z.object({
    search: z.string().trim().optional(),
  }),
}

export type CreateProductVariant = z.infer<typeof productVariantSchema.create>
export type GetProductVariant = z.infer<typeof productVariantSchema.get>
export type GetProductVariantOptions = z.infer<typeof productVariantSchema.getOptions>
