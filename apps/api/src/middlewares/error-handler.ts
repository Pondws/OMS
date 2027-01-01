import { ErrorRequestHandler } from "express"
import { ZodError } from "zod"

import { AppError } from "../errors/app-error"
import { toAppError } from "../errors/prisma-error"

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: "ข้อมูลไม่ถูกต้อง",
      errors: err.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    })
  }

  // จาก express.json()
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "รูปแบบ JSON ไม่ถูกต้อง" })
  }

  if (err?.type === "entity.too.large") {
    return res
      .status(413)
      .json({ message: "ข้อมูลมีขนาดใหญ่เกินไป กรุณาลดข้อความหรือจำนวนรายการแล้วลองใหม่" })
  }

  const appError = err instanceof AppError ? err : toAppError(err)
  if (appError) {
    const { statusCode, message, field, data, code } = appError
    if (statusCode >= 500) console.error(err)
    return res.status(statusCode).json({
      message,
      ...(code && { code }),
      ...(field && { errors: [{ field, message }] }),
      ...(data && { data }),
    })
  }

  console.error(err)
  return res.status(500).json({ message: "เกิดข้อผิดพลาด" })
}
