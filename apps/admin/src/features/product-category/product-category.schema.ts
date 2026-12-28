import { z } from "zod"

import { requiredTextSchema } from "@/lib/text-schema"

export const productCategoryFormSchema = z.object({
  name: requiredTextSchema("กรุณากรอกชื่อหมวดหมู่สินค้า").max(100, "ชื่อยาวได้ไม่เกิน 100 ตัวอักษร"),
  status: z.enum(["ACTIVE", "INACTIVE"]),
})
