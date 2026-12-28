import { z } from "zod"

export const productTagFormSchema = z.object({
  name: z.string().trim().min(1, "กรุณากรอกชื่อแท็กสินค้า").max(100, "ชื่อยาวได้ไม่เกิน 100 ตัวอักษร"),
  status: z.enum(["ACTIVE", "INACTIVE"]),
})
