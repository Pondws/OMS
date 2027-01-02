import { z } from "zod"

import { multilineTextSchema, requiredTextSchema } from "@/lib/text-schema"

import { TAG_COLOR_VALUES } from "./product-tag.colors"

// ต้องตรงกับ product-tag.schema.ts ของ API
export const TAG_LENGTH = { name: 100, description: 120 }

export const productTagFormSchema = z.object({
  name: requiredTextSchema("กรุณากรอกชื่อแท็กสินค้า").max(
    TAG_LENGTH.name,
    `ชื่อยาวได้ไม่เกิน ${TAG_LENGTH.name} ตัวอักษร`,
  ),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  color: z.enum(TAG_COLOR_VALUES),
  // ค่าว่างคือล้างคำอธิบาย
  description: multilineTextSchema().max(
    TAG_LENGTH.description,
    `คำอธิบายยาวได้ไม่เกิน ${TAG_LENGTH.description} ตัวอักษร`,
  ),
  /** เวอร์ชันที่กำลังแก้ ไม่มีตอนสร้าง */
  updatedAt: z.string().optional(),
})
