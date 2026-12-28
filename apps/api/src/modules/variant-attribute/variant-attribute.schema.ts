import { z } from "zod"

import { listQuerySchema } from "../../shared/schemas/list-query"

export const variantAttributeSchema = {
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

export type CreateVariantAttribute = z.infer<typeof variantAttributeSchema.create>
export type GetVariantAttribute = z.infer<typeof variantAttributeSchema.get>
export type GetVariantAttributeOptions = z.infer<typeof variantAttributeSchema.getOptions>
