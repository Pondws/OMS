import { RequestHandler } from "express"

import { AppError } from "../errors/app-error"
import { Feature, hasPermission, PermissionLevel } from "../permissions"

const LEVEL_BY_METHOD: Record<string, PermissionLevel> = {
  GET: "view",
  HEAD: "view",
  POST: "edit",
  PUT: "edit",
  PATCH: "edit",
}

/** ต้องอยู่หลัง `authenticate` */
export const requirePermission =
  (feature: Feature): RequestHandler =>
  (req, _res, next) => {
    const required = LEVEL_BY_METHOD[req.method] ?? "manage"
    if (!hasPermission(req.user!.role, feature, required)) {
      throw new AppError(403, "คุณไม่มีสิทธิ์ทำรายการนี้")
    }
    next()
  }
