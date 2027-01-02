import { z } from "zod"

import { listQuerySchema } from "../../shared/schemas/list-query"
import { sortQuery } from "../../shared/schemas/sort-query"
import { multilineTextSchema, requiredTextSchema } from "../../shared/schemas/text"
import { productTagSort } from "./product-tag.sort"

// ต้องตรงกับ product-tag.colors.ts ของ admin
const color = z.enum([
  "#F9DDE4",
  "#FBEFC2",
  "#FBE0CF",
  "#DDEDD5",
  "#DCE7F5",
  "#E7DFF3",
  "#D5EEE7",
  "#ECEBE7",
])

// ไม่ส่ง = คงค่าเดิม ส่วนค่าว่างหรือ null = ล้าง
const description = multilineTextSchema()
  .max(120)
  .transform((value) => value || null)
  .nullable()
  .optional()

export const productTagSchema = {
  create: z.strictObject({
    name: requiredTextSchema().max(100),
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
    color: color.optional(),
    description,
  }),
  update: z.strictObject({
    name: requiredTextSchema().max(100),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    color: color.optional(),
    description,
    /** ค่าที่ได้ตอนโหลด ใช้ตรวจว่ามีคนแก้ไปก่อนหรือไม่ */
    updatedAt: z.iso.datetime().transform((value) => new Date(value)),
  }),
  /** detach = ยอมให้แท็กหลุดจากสินค้าที่ใช้อยู่ */
  delete: z.strictObject({ detach: z.stringbool().default(false) }),
  get: listQuerySchema.pick({ page: true, limit: true }).and(sortQuery(productTagSort)),
}

export type CreateProductTag = z.infer<typeof productTagSchema.create>
export type UpdateProductTag = z.infer<typeof productTagSchema.update>
export type DeleteProductTag = z.infer<typeof productTagSchema.delete>
export type GetProductTag = z.infer<typeof productTagSchema.get>
