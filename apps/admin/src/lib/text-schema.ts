import { z } from "zod"

// ต้องตรงกับ shared/schemas/text.ts ของ API
// \p{Cs} คือ surrogate ที่ไม่ครบคู่ PostgreSQL เก็บไม่ได้
const SINGLE_LINE = /^[^\p{Cc}\p{Cs}]*$/u
const MULTI_LINE = /^(?:[^\p{Cc}\p{Cs}]|[\t\n\r])*$/u
/** มีอักขระที่มองเห็นอย่างน้อย 1 ตัว (U+2800 คืออักษรเบรลล์ช่องว่าง) */
const VISIBLE = /[^\p{C}\p{Z}\p{Default_Ignorable_Code_Point}\u2800]/u

const base = () => z.string().normalize("NFC").trim()

export const textSchema = () => base().regex(SINGLE_LINE, "มีอักขระที่ใช้ไม่ได้")

export const multilineTextSchema = () => base().regex(MULTI_LINE, "มีอักขระที่ใช้ไม่ได้")

export const requiredTextSchema = (message: string) => textSchema().regex(VISIBLE, message)
