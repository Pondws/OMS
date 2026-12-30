import { z } from "zod"

/** path ที่ API สร้างตอนอัปโหลดลงโฟลเดอร์นี้เท่านั้น (ไม่รับไฟล์ -sm) */
export const webpPathSchema = (folder: string) =>
  z
    .string()
    .regex(
      new RegExp(`^${folder}/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\\.webp$`),
      "รูปไม่ถูกต้อง",
    )
