import { Request, Response } from "express"

import { AppError } from "../../errors/app-error"
import { uploadImageService } from "./upload-image.service"

export const uploadImageController = async (req: Request, res: Response) => {
  const files = req.files as Express.Multer.File[] | undefined
  if (!files?.length) throw new AppError(400, "ไม่พบไฟล์")

  const data = await uploadImageService(files, req.body.folder)
  res.json({ data })
}
