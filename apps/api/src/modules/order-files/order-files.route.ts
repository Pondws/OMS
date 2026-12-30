import { Router } from "express"

import { uploadImageMiddleware } from "../../middlewares/upload-image.middleware"
import { validate } from "../../middlewares/validate"
import { uploadOrderFilesController } from "./order-files.controller"
import { uploadOrderFilesSchema } from "./order-files.schema"

export const orderFilesRouter = Router()

// multer ต้องมาก่อน เพราะเป็นตัวอ่าน body ของ multipart
orderFilesRouter.post(
  "/",
  uploadImageMiddleware,
  validate({ body: uploadOrderFilesSchema.body }),
  uploadOrderFilesController,
)
