import { RequestHandler } from "express"
import multer from "multer"

import { AppError } from "../errors/app-error"

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]
const MAX_FILES = 10

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: MAX_FILES }, // 5MB ต่อไฟล์, สูงสุด 10 ไฟล์
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) return cb(null, true)

    cb(new AppError(400, "รองรับเฉพาะ JPG, PNG, WEBP"))
  },
}).array("images", MAX_FILES)

const MULTER_MESSAGES: Record<string, string> = {
  LIMIT_FILE_SIZE: "รูปต้องมีขนาดไม่เกิน 5 MB",
  LIMIT_FILE_COUNT: `อัปโหลดได้ครั้งละไม่เกิน ${MAX_FILES} รูป`,
}

export const uploadImageMiddleware: RequestHandler = (req, res, next) =>
  upload(req, res, (err: unknown) => {
    if (!err || err instanceof AppError) return next(err)

    // เก็บไฟล์ในหน่วยความจำ error ที่เหลือจึงมาจากคำขอที่ผิดรูปแบบ
    const code = err instanceof multer.MulterError ? err.code : ""
    next(new AppError(400, MULTER_MESSAGES[code] ?? "อ่านไฟล์ที่ส่งมาไม่สำเร็จ"))
  })
