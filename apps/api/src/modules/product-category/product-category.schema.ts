import { z } from "zod"

import { getSearchOptionsSchema } from "../../shared/schemas/get-search-options"
import { checkDateRange, listQuerySchema } from "../../shared/schemas/list-query"
import { slugSchema } from "../../shared/schemas/slug"
import { sortQuery } from "../../shared/schemas/sort-query"
import { requiredTextSchema, textSchema } from "../../shared/schemas/text"
import { imagePathSchema } from "../upload-image/upload-image.schema"
import { productCategorySort } from "./product-category.sort"

// ไม่ส่งคือใช้รูปเดิม ส่วน null คือเอารูปออก
const categoryImagePathSchema = imagePathSchema("product-categories").nullable().optional()

// ตอนแก้ไข ไม่ส่งคืออยู่หมวดหลักเดิม ส่วน null คือเป็นหมวดหลัก
const parentIdSchema = z.uuid("หมวดหลักไม่ถูกต้อง").toLowerCase().nullable().optional()

export const productCategorySchema = {
  create: z.strictObject({
    name: requiredTextSchema().max(100),
    slug: slugSchema,
    parentId: parentIdSchema,
    imagePath: categoryImagePathSchema,
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  }),
  update: z.strictObject({
    name: requiredTextSchema().max(100),
    slug: slugSchema,
    parentId: parentIdSchema,
    imagePath: categoryImagePathSchema,
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
    /** ค่าที่ได้ตอนโหลด ใช้ตรวจว่ามีคนแก้ไปก่อนหรือไม่ */
    updatedAt: z.iso.datetime().transform((value) => new Date(value)),
  }),
  /** moveTo = ย้ายสินค้าทั้งหมดไปหมวดนี้ก่อนลบ */
  delete: z.strictObject({ moveTo: z.uuid("หมวดปลายทางไม่ถูกต้อง").toLowerCase().optional() }),
  move: z.strictObject({ direction: z.enum(["UP", "DOWN"]) }),
  get: listQuerySchema
    .extend({
      name: textSchema().optional(),
      status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    })
    .superRefine(checkDateRange)
    .and(sortQuery(productCategorySort)),
  /** includeInactive ใช้กับตัวกรอง ส่วนฟอร์มที่เลือกหมวดให้สินค้าต้องไม่ส่ง */
  getOptions: getSearchOptionsSchema.extend({ includeInactive: z.stringbool().default(false) }),
}

export type CreateProductCategory = z.infer<typeof productCategorySchema.create>
export type UpdateProductCategory = z.infer<typeof productCategorySchema.update>
export type DeleteProductCategory = z.infer<typeof productCategorySchema.delete>
export type MoveProductCategory = z.infer<typeof productCategorySchema.move>
export type GetProductCategory = z.infer<typeof productCategorySchema.get>
export type GetProductCategoryOptions = z.infer<typeof productCategorySchema.getOptions>
