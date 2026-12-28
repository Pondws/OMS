import { z } from "zod"

export const UPLOAD_FOLDERS = ["products", "product-categories", "avatars"] as const

export const uploadImageSchema = {
  body: z.strictObject({
    folder: z.enum(UPLOAD_FOLDERS),
  }),
}
