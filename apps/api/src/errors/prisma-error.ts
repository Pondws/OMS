import { Prisma } from "../../generated/prisma/client"
import { AppError } from "./app-error"

// ท้ายชื่อ unique index → ข้อความ
const DUPLICATE_MESSAGES = {
  _name_key: "ชื่อนี้ถูกใช้แล้ว",
  _slug_key: "slug นี้ถูกใช้แล้ว",
  _sku_key: "รหัส SKU นี้ถูกใช้แล้ว",
  _code_key: "รหัสนี้ถูกใช้แล้ว",
  _path_key: "มีรูปที่ถูกใช้กับสินค้าอื่นแล้ว กรุณาอัปโหลดใหม่",
  _url_key: "มีรูปที่ถูกใช้กับสินค้าอื่นแล้ว กรุณาอัปโหลดใหม่",
  _sort_order_key: "ลำดับรูปซ้ำกัน",
}

// ท้ายชื่อ CHECK → ข้อความ ใช้คำแรกที่ตรง _compare_at_price_check จึงต้องมาก่อน _price_check
const CHECK_MESSAGES = {
  _name_check: "ชื่อต้องไม่ว่าง",
  _sku_check: "รหัส SKU ต้องไม่ว่าง",
  _sku_prefix_check: "รหัสนำหน้า SKU ใช้ได้เฉพาะ A–Z 0–9 และ - คั่นกลาง ไม่เกิน 20 ตัว",
  _stock_check: "สต็อกต้องไม่ติดลบ",
  _compare_at_price_check: "ราคาก่อนลดต้องมากกว่าราคาขาย",
  _price_check: "ราคาต้องมากกว่า 0",
  _color_hex_check: "รหัสสีไม่ถูกต้อง",
  _slug_check: "slug ไม่ถูกต้อง",
  _path_check: "รูปไม่ถูกต้อง",
  _parent_id_check: "หมวดหลักต้องไม่ใช่ตัวเอง",
  _tag_color_check: "รหัสสีไม่ถูกต้อง",
  _description_check: "คำอธิบายต้องไม่เกิน 120 ตัวอักษร",
  _attribute_code_check: "รหัสคุณลักษณะใช้ได้เฉพาะ A–Z 0–9 และ _ ไม่เกิน 20 ตัว",
  _option_code_check: "รหัสตัวเลือกใช้ได้เฉพาะ A–Z และ 0–9 ไม่เกิน 10 ตัว",
}

type DriverError = {
  driverAdapterError?: {
    cause?: {
      kind?: string
      originalCode?: string
      originalMessage?: string
      constraint?: { index?: string }
    }
  }
}

const driverCause = (meta: Record<string, unknown> | undefined) =>
  (meta as DriverError | undefined)?.driverAdapterError?.cause

const messageFor = (messages: Record<string, string>, constraint: string | undefined) =>
  Object.entries(messages).find(([suffix]) => constraint?.endsWith(suffix))?.[1]

const duplicateMessage = (meta: Record<string, unknown> | undefined) => {
  const index = driverCause(meta)?.constraint?.index
  return messageFor(DUPLICATE_MESSAGES, index) ?? "ข้อมูลนี้ซ้ำกับรายการที่มีอยู่แล้ว"
}

// ชื่อ unique index → ช่องที่ผู้ใช้ต้องแก้
const DUPLICATE_FIELDS: Record<string, string | undefined> = {
  variant_attribute_code_key: "code",
  product_category_slug_key: "slug",
}

const duplicateField = (meta: Record<string, unknown> | undefined) =>
  DUPLICATE_FIELDS[driverCause(meta)?.constraint?.index ?? ""]

// Prisma ไม่มีรหัสเฉพาะของ CHECK และส่งชื่อข้อจำกัดมาแค่ในข้อความของ PostgreSQL
const checkViolationMessage = (meta: Record<string, unknown> | undefined) => {
  const cause = driverCause(meta)
  if (cause?.originalCode !== "23514") return undefined
  const constraint = cause.originalMessage?.match(/check constraint "([^"]+)"/)?.[1]
  return messageFor(CHECK_MESSAGES, constraint) ?? "ข้อมูลไม่ถูกต้อง"
}

// PostgreSQL 18 ใช้รหัส 23001 กับ RESTRICT ส่วนรุ่นก่อนใช้ 23503 ร่วมกับการอ้างถึงข้อมูลที่ไม่มี จึงแยกจากข้อความ
const isDeleteBlocked = (err: Prisma.PrismaClientKnownRequestError) =>
  err.code === "P2003" &&
  !!driverCause(err.meta)?.originalMessage?.startsWith("update or delete on table")

const deleteBlockedMessage = (meta: Record<string, unknown> | undefined) =>
  driverCause(meta)?.originalMessage?.includes('"product_category_parent_id_fkey"')
    ? "ต้องย้ายหรือลบหมวดย่อยก่อน"
    : "ลบไม่ได้ เพราะมีสินค้าใช้อยู่"

// คำสั่ง SQL ตรงได้ P2010 เสมอ จึงต้องดูสาเหตุจาก driver ด้วย
const isDuplicate = (err: Prisma.PrismaClientKnownRequestError) =>
  err.code === "P2002" || driverCause(err.meta)?.kind === "UniqueConstraintViolation"

const isWriteConflict = (err: Prisma.PrismaClientKnownRequestError) =>
  err.code === "P2034" || driverCause(err.meta)?.kind === "TransactionWriteConflict"

/** แปลง error ของ Prisma ที่ผู้ใช้แก้เองได้ ที่เหลือคืน undefined ให้ตอบ 500 */
export const toAppError = (err: unknown) => {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError)) return undefined
  if (isDuplicate(err)) {
    return new AppError(409, duplicateMessage(err.meta), duplicateField(err.meta))
  }
  if (isWriteConflict(err)) {
    return new AppError(409, "มีคนบันทึกข้อมูลที่เกี่ยวข้องพร้อมกัน กรุณาลองใหม่")
  }
  if (err.code === "P2025") return new AppError(404, "ไม่พบข้อมูลนี้")
  if (isDeleteBlocked(err)) return new AppError(409, deleteBlockedMessage(err.meta))

  const checkMessage = checkViolationMessage(err.meta)
  if (checkMessage) return new AppError(400, checkMessage)
  return undefined
}
