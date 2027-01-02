import { z } from "zod"

import { webpPathSchema } from "../../shared/schemas/webp-path"

export const UPLOAD_FOLDERS = ["products", "product-categories", "product-sets", "avatars"] as const
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number]

export const uploadImageSchema = {
  body: z.strictObject({
    folder: z.enum(UPLOAD_FOLDERS),
  }),
}

/** รูปที่ได้จาก POST /upload-image ของโฟลเดอร์นี้เท่านั้น */
export const imagePathSchema = (folder: UploadFolder) => webpPathSchema(folder)
