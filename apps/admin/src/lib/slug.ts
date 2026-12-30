import { z } from "zod"

// ต้องตรงกับ shared/schemas/slug.ts ของ API
export const slugSchema = z
  .string()
  .trim()
  .min(1, "กรุณากรอก slug")
  .max(120, "slug ยาวได้ไม่เกิน 120 ตัวอักษร")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "ใช้ได้เฉพาะ a-z, 0-9 และ - เท่านั้น")

/** ชื่อที่ไม่มีตัวอักษรอังกฤษได้ค่าว่าง เพราะ "เค้ก 2 ปอนด์" จะเหลือแค่ "2" ซึ่งไม่สื่อความหมาย */
export function slugify(name: string) {
  if (!/[a-z]/i.test(name)) return ""
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-|-$/g, "")
}
