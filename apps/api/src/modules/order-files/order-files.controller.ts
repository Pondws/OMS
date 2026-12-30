import { Request, Response } from "express"

import { AppError } from "../../errors/app-error"
import { uploadOrderFiles } from "./order-files.service"

export const uploadOrderFilesController = async (req: Request, res: Response) => {
  const files = req.files as Express.Multer.File[] | undefined
  if (!files?.length) throw new AppError(400, "ไม่พบไฟล์")

  const data = await uploadOrderFiles(files, req.body.folder)
  res.json({ data })
}
