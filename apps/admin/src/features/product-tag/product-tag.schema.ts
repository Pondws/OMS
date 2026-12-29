import { z } from "zod"

import { multilineTextSchema, requiredTextSchema } from "@/lib/text-schema"

import { TAG_COLOR_VALUES } from "./product-tag.colors"

export const productTagFormSchema = z.object({
  name: requiredTextSchema("กรุณากรอกชื่อแท็กสินค้า").max(100, "ชื่อยาวได้ไม่เกิน 100 ตัวอักษร"),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  color: z.enum(TAG_COLOR_VALUES),
  // ค่าว่างคือล้างคำอธิบาย
  description: multilineTextSchema().max(120, "คำอธิบายยาวได้ไม่เกิน 120 ตัวอักษร"),
})
