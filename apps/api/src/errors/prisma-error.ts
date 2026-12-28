import { Prisma } from "../../generated/prisma/client"
import { AppError } from "./app-error"

// ท้ายชื่อ unique index → ข้อความ
const DUPLICATE_MESSAGES = {
  _name_key: "ชื่อนี้ถูกใช้แล้ว",
  _slug_key: "slug นี้ถูกใช้แล้ว",
  _sku_key: "รหัส SKU นี้ถูกใช้แล้ว",
  _path_key: "มีรูปที่ถูกใช้กับสินค้าอื่นแล้ว กรุณาอัปโหลดใหม่",
  _url_key: "มีรูปที่ถูกใช้กับสินค้าอื่นแล้ว กรุณาอัปโหลดใหม่",
}

const duplicateMessage = (meta: Record<string, unknown> | undefined) => {
  const { driverAdapterError } = (meta ?? {}) as {
    driverAdapterError?: { cause?: { constraint?: { index?: string } } }
  }
  const index = driverAdapterError?.cause?.constraint?.index
  const match = Object.entries(DUPLICATE_MESSAGES).find(([suffix]) => index?.endsWith(suffix))
  return match?.[1] ?? "ข้อมูลนี้ซ้ำกับรายการที่มีอยู่แล้ว"
}

/** แปลง error ของ Prisma ที่ผู้ใช้แก้เองได้ ที่เหลือคืน undefined ให้ตอบ 500 */
export const toAppError = (err: unknown) => {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError)) return undefined
  if (err.code === "P2002") return new AppError(409, duplicateMessage(err.meta))
  if (err.code === "P2025") return new AppError(404, "ไม่พบข้อมูลนี้")
  return undefined
}
