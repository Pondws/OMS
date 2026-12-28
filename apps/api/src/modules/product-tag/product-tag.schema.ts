import { z } from "zod"

import { listQuerySchema } from "../../shared/schemas/list-query"
import { requiredTextSchema } from "../../shared/schemas/text"

export const productTagSchema = {
  create: z.strictObject({
    name: requiredTextSchema().max(100),
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  }),
  update: z.strictObject({
    name: requiredTextSchema().max(100),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  }),
  /** detach = ยอมให้แท็กหลุดจากสินค้าที่ใช้อยู่ */
  delete: z.strictObject({ detach: z.stringbool().default(false) }),
  get: listQuerySchema.pick({ page: true, limit: true }),
}

export type CreateProductTag = z.infer<typeof productTagSchema.create>
export type UpdateProductTag = z.infer<typeof productTagSchema.update>
export type DeleteProductTag = z.infer<typeof productTagSchema.delete>
export type GetProductTag = z.infer<typeof productTagSchema.get>
