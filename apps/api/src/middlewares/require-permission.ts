import { RequestHandler } from "express"

import { AppError } from "../errors/app-error"
import { Feature, hasPermission, PermissionLevel } from "../permissions"

const READ_METHODS = ["GET", "HEAD"]
const WRITE_METHODS = ["POST", "PUT", "PATCH"]

/** ต้องอยู่หลัง `authenticate` ส่วน `writeLevel` คือระดับที่ใช้เพิ่มหรือแก้ข้อมูลได้ */
export const requirePermission =
  (feature: Feature, writeLevel: PermissionLevel = "edit"): RequestHandler =>
  (req, _res, next) => {
    const required = READ_METHODS.includes(req.method)
      ? "view"
      : WRITE_METHODS.includes(req.method)
        ? writeLevel
        : "manage"
    if (!hasPermission(req.user!.role, feature, required)) {
      throw new AppError(403, "คุณไม่มีสิทธิ์ทำรายการนี้")
    }
    next()
  }
