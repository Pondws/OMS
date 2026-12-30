import { z } from "zod"

import { webpPathSchema } from "../../shared/schemas/webp-path"

export const ORDER_FILE_FOLDERS = ["slips", "references"] as const
export type OrderFileFolder = (typeof ORDER_FILE_FOLDERS)[number]

export const uploadOrderFilesSchema = {
  body: z.strictObject({
    folder: z.enum(ORDER_FILE_FOLDERS),
  }),
}

/** ไฟล์ที่ได้จาก POST /order-files ของโฟลเดอร์นี้เท่านั้น */
export const orderFilePathSchema = (folder: OrderFileFolder) => webpPathSchema(folder)
