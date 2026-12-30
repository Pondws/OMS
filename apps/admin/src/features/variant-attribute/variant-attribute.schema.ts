import { z } from "zod"

import { Helper } from "@/lib/helper-function"
import { requiredTextSchema } from "@/lib/text-schema"

import {
  ATTRIBUTE_CODE,
  MAX_ATTRIBUTE_CODE,
  MAX_OPTION_CODE,
  OPTION_CODE,
} from "./variant-attribute.code"
import { VariantAttributeType } from "./variant-attribute.types"

export const DEFAULT_HEX = "#000000"

// ต้องตรงกับ variant-attribute.schema.ts ของ API
export const MAX_OPTIONS = 50
export const MAX_NAME_LENGTH = 100

export const DISPLAY_TYPES = [
  "TEXT",
  "CIRCLE",
] as const satisfies readonly VariantAttributeType.DisplayType[]

export const DISPLAY_TYPE_LABEL: Record<VariantAttributeType.DisplayType, string> = {
  TEXT: "ปุ่มข้อความ",
  CIRCLE: "วงกลมสี",
}

const codeSchema = (pattern: RegExp, message: string) =>
  z.string().trim().min(1, "กรุณากรอกรหัส").regex(pattern, message).toUpperCase()

/** รหัสมีคนกำหนดแล้ว ห้ามเติมทับจากชื่อ */
const codeEdited = z.boolean()

export const variantAttributeSchema = z
  .object({
    name: requiredTextSchema("กรุณากรอกชื่อคุณลักษณะ").max(
      MAX_NAME_LENGTH,
      `ชื่อยาวได้ไม่เกิน ${MAX_NAME_LENGTH} ตัวอักษร`,
    ),
    code: codeSchema(ATTRIBUTE_CODE, `ใช้ได้เฉพาะ A–Z 0–9 และ _ ไม่เกิน ${MAX_ATTRIBUTE_CODE} ตัว`),
    codeEdited,
    status: z.enum(["ACTIVE", "INACTIVE"]),
    type: z.enum(DISPLAY_TYPES),
    /** เวอร์ชันที่กำลังแก้ ไม่มีตอนสร้าง */
    updatedAt: z.string().optional(),
    options: z
      .array(
        z.object({
          id: z.string().optional(),
          name: requiredTextSchema("กรุณากรอกชื่อตัวเลือก").max(
            MAX_NAME_LENGTH,
            `ชื่อยาวได้ไม่เกิน ${MAX_NAME_LENGTH} ตัวอักษร`,
          ),
          code: codeSchema(OPTION_CODE, `ใช้ได้เฉพาะ A–Z และ 0–9 ไม่เกิน ${MAX_OPTION_CODE} ตัว`),
          codeEdited,
          colorHex: z.string(),
        }),
      )
      .min(1, "ต้องมีตัวเลือกอย่างน้อย 1 ตัว")
      .max(MAX_OPTIONS, `มีตัวเลือกได้ไม่เกิน ${MAX_OPTIONS} ตัว`),
  })
  .superRefine((values, ctx) => {
    Helper.findDuplicateIndexes(values.options.map((o) => o.name)).forEach((index) => {
      ctx.addIssue({ code: "custom", path: ["options", index, "name"], message: "ชื่อตัวเลือกซ้ำกัน" })
    })
    Helper.findDuplicateIndexes(values.options.map((o) => o.code)).forEach((index) => {
      ctx.addIssue({ code: "custom", path: ["options", index, "code"], message: "รหัสซ้ำกัน" })
    })

    if (values.type === "CIRCLE") {
      values.options.forEach((option, index) => {
        if (!Helper.isHex(option.colorHex)) {
          ctx.addIssue({
            code: "custom",
            path: ["options", index, "colorHex"],
            message: "รหัสสีต้องเป็น #RRGGBB",
          })
        }
      })
    }
  })

export type VariantAttributeFormValues = z.infer<typeof variantAttributeSchema>
export type OptionFormValue = VariantAttributeFormValues["options"][number]

export const EMPTY_OPTION: OptionFormValue = {
  name: "",
  code: "",
  codeEdited: false,
  colorHex: DEFAULT_HEX,
}

export const DEFAULT_VALUES: VariantAttributeFormValues = {
  name: "",
  code: "",
  codeEdited: false,
  status: "ACTIVE",
  type: "TEXT",
  options: [EMPTY_OPTION],
}

export function toFormValues(
  data: VariantAttributeType.VariantAttribute,
): VariantAttributeFormValues {
  return {
    name: data.name,
    code: data.code ?? "",
    codeEdited: !!data.code,
    status: data.status,
    type: data.type ?? "TEXT",
    updatedAt: data.updatedAt,
    options: Helper.sortBySortOrder(data.options).map((o) => ({
      id: o.id,
      name: o.name,
      code: o.code ?? "",
      codeEdited: !!o.code,
      colorHex: o.colorHex ?? DEFAULT_HEX,
    })),
  }
}

/** ข้อมูลที่โหลดใหม่เบื้องหลังต้องไม่ทับสิ่งที่กำลังพิมพ์ */
export const shouldLoadData = (
  data: Pick<VariantAttributeType.VariantAttribute, "updatedAt">,
  loadedAt: string | undefined,
  isDirty: boolean,
) => !isDirty && data.updatedAt !== loadedAt

export function toPayload(
  values: VariantAttributeFormValues,
): VariantAttributeType.VariantAttributeForm {
  const isCircle = values.type === "CIRCLE"
  return {
    name: values.name,
    code: values.code,
    status: values.status,
    type: values.type,
    ...(values.updatedAt && { updatedAt: values.updatedAt }),
    options: values.options.map((o) => ({
      ...(o.id && { id: o.id }),
      name: o.name,
      code: o.code,
      // ปุ่มข้อความไม่ต้องมีรหัสสี แต่ในฟอร์มยังเก็บไว้ สลับกลับมาแล้วค่าเดิมยังอยู่
      colorHex: isCircle ? o.colorHex.toUpperCase() : null,
    })),
  }
}
