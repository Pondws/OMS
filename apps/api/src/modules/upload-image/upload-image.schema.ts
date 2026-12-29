import { z } from "zod"

export const UPLOAD_FOLDERS = ["products", "product-categories", "avatars"] as const
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number]

export const uploadImageSchema = {
  body: z.strictObject({
    folder: z.enum(UPLOAD_FOLDERS),
  }),
}

/** รูปที่ได้จาก POST /upload-image ของโฟลเดอร์นี้เท่านั้น (ไม่รับไฟล์ -sm) */
export const imagePathSchema = (folder: UploadFolder) =>
  z
    .string()
    .regex(
      new RegExp(`^${folder}/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\\.webp$`),
      "รูปไม่ถูกต้อง",
    )
