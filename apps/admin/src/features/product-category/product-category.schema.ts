import { z } from "zod"

import { slugSchema } from "@/lib/slug"
import { requiredTextSchema } from "@/lib/text-schema"

// ต้องตรงกับ product-category.schema.ts ของ API
export const MAX_NAME_LENGTH = 100

export const productCategoryFormSchema = z.object({
  name: requiredTextSchema("กรุณากรอกชื่อหมวดหมู่สินค้า").max(
    MAX_NAME_LENGTH,
    `ชื่อยาวได้ไม่เกิน ${MAX_NAME_LENGTH} ตัวอักษร`,
  ),
  slug: slugSchema,
  /** ผู้ใช้แก้ slug เองแล้ว ใช้เฉพาะตอนสร้าง ไม่ส่งไป API */
  slugEdited: z.boolean(),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  image: z.object({ path: z.string(), url: z.string() }).nullable(),
  parent: z.object({ value: z.string(), label: z.string() }).nullable(),
  /** เวอร์ชันที่กำลังแก้ ไม่มีตอนสร้าง */
  updatedAt: z.string().optional(),
})

export type ProductCategoryFormValues = z.infer<typeof productCategoryFormSchema>
