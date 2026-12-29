import { z } from "zod"

import { slugSchema } from "@/lib/slug"
import { requiredTextSchema } from "@/lib/text-schema"

export const productCategoryFormSchema = z.object({
  name: requiredTextSchema("กรุณากรอกชื่อหมวดหมู่สินค้า").max(100, "ชื่อยาวได้ไม่เกิน 100 ตัวอักษร"),
  slug: slugSchema,
  /** ผู้ใช้แก้ slug เองแล้ว ใช้เฉพาะตอนสร้าง ไม่ส่งไป API */
  slugEdited: z.boolean(),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  image: z.object({ path: z.string(), url: z.string() }).nullable(),
  parent: z.object({ value: z.string(), label: z.string() }).nullable(),
})

export type ProductCategoryFormValues = z.infer<typeof productCategoryFormSchema>
