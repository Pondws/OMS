import { z } from "zod"

import { checkDateRange, listQuerySchema } from "../../shared/schemas/list-query"
import { sortQuery } from "../../shared/schemas/sort-query"
import { requiredTextSchema, textSchema } from "../../shared/schemas/text"
import { variantAttributeSort } from "./variant-attribute.sort"

const MAX_OPTIONS = 50
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/

const status = z.enum(["ACTIVE", "INACTIVE"])
const type = z.enum(["TEXT", "CIRCLE"])

// ตรวจก่อนแปลงเป็นตัวพิมพ์ใหญ่ ไม่งั้น "ß" จะกลายเป็น "SS" แล้วผ่าน
const attributeCode = z
  .string()
  .trim()
  .regex(/^[A-Z0-9_]{1,20}$/i, "รหัสใช้ได้เฉพาะ A–Z 0–9 และ _ ไม่เกิน 20 ตัว")
  .toUpperCase()
const optionCode = z
  .string()
  .trim()
  .regex(/^[A-Z0-9]{1,10}$/i, "รหัสใช้ได้เฉพาะ A–Z และ 0–9 ไม่เกิน 10 ตัว")
  .toUpperCase()

const optionSchema = z.strictObject({
  name: requiredTextSchema().max(100),
  code: optionCode,
  colorHex: z.string().regex(HEX_COLOR, "รหัสสีต้องเป็น #RRGGBB").nullable(),
})

const optionsSchema = <T extends z.ZodType>(option: T) =>
  z.array(option).min(1).max(MAX_OPTIONS, `มีได้ไม่เกิน ${MAX_OPTIONS} ค่า`)

const createFields = z.strictObject({
  name: requiredTextSchema().max(100),
  code: attributeCode,
  status: status.default("ACTIVE"),
  type: type.default("TEXT"),
  options: optionsSchema(optionSchema),
})

const checkOptions = (
  { type, options }: Pick<z.infer<typeof createFields>, "type" | "options">,
  ctx: z.RefinementCtx,
) => {
  const names = new Set<string>()
  const codes = new Set<string>()
  options.forEach((option, index) => {
    const issue = (field: string, message: string) =>
      ctx.addIssue({ code: "custom", path: ["options", index, field], message })

    const name = option.name.toLowerCase()
    if (names.has(name)) issue("name", "ชื่อค่าซ้ำกัน")
    names.add(name)

    if (codes.has(option.code)) issue("code", "รหัสซ้ำกัน")
    codes.add(option.code)

    if (type === "CIRCLE" && !option.colorHex) issue("colorHex", "แบบวงกลมสีต้องมีรหัสสี")
    if (type === "TEXT" && option.colorHex) issue("colorHex", "แบบข้อความต้องไม่มีรหัสสี")
  })
}

export const variantAttributeSchema = {
  create: createFields.superRefine(checkOptions),
  update: createFields
    .extend({
      // ไม่มีค่าเริ่มต้น ไม่งั้นคำขอที่ไม่ส่งมาจะเปิดคุณลักษณะที่ปิดอยู่โดยไม่รู้ตัว
      status,
      type,
      /** ค่าที่ได้ตอนโหลด ใช้ตรวจว่ามีคนแก้ไปก่อนหรือไม่ */
      updatedAt: z.iso.datetime().transform((value) => new Date(value)),
      /** มี id = ตัวเลือกเดิม ไม่มี = สร้างใหม่ */
      options: optionsSchema(optionSchema.extend({ id: z.uuid("id ไม่ถูกต้อง").optional() })),
    })
    .superRefine(checkOptions),
  get: listQuerySchema
    .extend({
      name: textSchema().optional(),
      status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
      ...sortQuery(variantAttributeSort),
    })
    .superRefine(checkDateRange),
  getOptions: z.object({
    search: textSchema().optional(),
  }),
}

export type CreateVariantAttribute = z.infer<typeof variantAttributeSchema.create>
export type UpdateVariantAttribute = z.infer<typeof variantAttributeSchema.update>
export type GetVariantAttribute = z.infer<typeof variantAttributeSchema.get>
export type GetVariantAttributeOptions = z.infer<typeof variantAttributeSchema.getOptions>
