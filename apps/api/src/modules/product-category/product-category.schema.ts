import { z } from "zod"

import { checkDateRange, listQuerySchema } from "../../shared/schemas/list-query"
import { slugSchema } from "../../shared/schemas/slug"
import { requiredTextSchema, textSchema } from "../../shared/schemas/text"
import { imagePathSchema } from "../upload-image/upload-image.schema"

// ไม่ส่งคือใช้รูปเดิม ส่วน null คือเอารูปออก
const categoryImagePathSchema = imagePathSchema("product-categories").nullable().optional()

export const productCategorySchema = {
  create: z.strictObject({
    name: requiredTextSchema().max(100),
    slug: slugSchema,
    imagePath: categoryImagePathSchema,
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  }),
  update: z.strictObject({
    name: requiredTextSchema().max(100),
    slug: slugSchema,
    imagePath: categoryImagePathSchema,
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
