import { Router } from "express"
import { uploadImageController } from "./upload-image.controller"
import { uploadImageMiddleware } from "../../middlewares/upload-image.middleware"

const router = Router()

router.post("/upload-image", uploadImageMiddleware, uploadImageController)

export default router
