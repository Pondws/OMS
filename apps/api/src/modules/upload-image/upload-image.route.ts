import { Router } from "express"

import { uploadImageMiddleware } from "../../middlewares/upload-image.middleware"
import { validate } from "../../middlewares/validate"
import { uploadImageController } from "./upload-image.controller"
import { uploadImageSchema } from "./upload-image.schema"

export const uploadImageRouter = Router()

// multer ต้องมาก่อน เพราะเป็นตัวอ่าน body ของ multipart
uploadImageRouter.post(
  "/upload-image",
  uploadImageMiddleware,
  validate({ body: uploadImageSchema.body }),
  uploadImageController,
)
