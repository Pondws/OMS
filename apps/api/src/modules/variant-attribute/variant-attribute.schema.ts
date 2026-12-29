import { z } from "zod"

import { checkDateRange, listQuerySchema } from "../../shared/schemas/list-query"
import { requiredTextSchema, textSchema } from "../../shared/schemas/text"

const MAX_OPTIONS = 50
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/

const status = z.enum(["ACTIVE", "INACTIVE"])
const type = z.enum(["TEXT", "CIRCLE"])

const optionSchema = z.strictObject({
  name: requiredTextSchema().max(100),
  colorHex: z.string().regex(HEX_COLOR, "รหัสสีต้องเป็น #RRGGBB").nullable(),
})

const optionsSchema = <T extends z.ZodType>(option: T) =>
  z.array(option).min(1).max(MAX_OPTIONS, `มีได้ไม่เกิน ${MAX_OPTIONS} ค่า`)

const createFields = z.strictObject({
  name: requiredTextSchema().max(100),
  status: status.default("ACTIVE"),
  type: type.default("TEXT"),
  options: optionsSchema(optionSchema),
})

const checkOptions = (
  { type, options }: Pick<z.infer<typeof createFields>, "type" | "options">,
  ctx: z.RefinementCtx,
) => {
  const names = new Set<string>()
  options.forEach((option, index) => {
    const issue = (field: string, message: string) =>
      ctx.addIssue({ code: "custom", path: ["options", index, field], message })

    const name = option.name.toLowerCase()
    if (names.has(name)) issue("name", "ชื่อค่าซ้ำกัน")
    names.add(name)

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
