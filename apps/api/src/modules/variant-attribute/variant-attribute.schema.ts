import { z } from "zod"

import { checkDateRange, listQuerySchema } from "../../shared/schemas/list-query"
import { requiredTextSchema, textSchema } from "../../shared/schemas/text"

const MAX_OPTIONS = 50
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/

export const variantAttributeSchema = {
  create: z
    .strictObject({
      name: requiredTextSchema().max(100),
      status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
      type: z.enum(["TEXT", "CIRCLE"]).default("TEXT"),
      options: z
        .array(
          z.strictObject({
            name: requiredTextSchema().max(100),
            colorHex: z.string().regex(HEX_COLOR, "รหัสสีต้องเป็น #RRGGBB").nullable(),
          }),
        )
        .min(1)
        .max(MAX_OPTIONS, `มีได้ไม่เกิน ${MAX_OPTIONS} ค่า`),
    })
    .superRefine(({ type, options }, ctx) => {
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
    }),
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
export type GetVariantAttribute = z.infer<typeof variantAttributeSchema.get>
export type GetVariantAttributeOptions = z.infer<typeof variantAttributeSchema.getOptions>
