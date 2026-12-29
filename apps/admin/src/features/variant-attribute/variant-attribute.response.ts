import { z } from "zod"

const status = z.enum(["ACTIVE", "INACTIVE"])
const type = z.enum(["TEXT", "CIRCLE"])

const option = z.object({
  id: z.string(),
  name: z.string(),
  /** รายการที่สร้างก่อนมีรหัสเป็น null */
  code: z.string().nullable(),
  colorHex: z.string().nullable(),
  sortOrder: z.number(),
})

/** รายตัวบอกด้วยว่าตัวเลือกไหนลบไม่ได้ */
const detailOption = option.extend({
  /** มี SKU หรือกลุ่มรูปใช้อยู่ รวมสินค้าที่ลบแล้ว */
  inUse: z.boolean(),
})

const summary = z.object({
  id: z.string(),
  name: z.string(),
  /** รายการที่สร้างก่อนมีรหัสเป็น null */
  code: z.string().nullable(),
  type,
  status,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

const detail = summary.extend({
  /** มีสินค้าใช้อยู่ รวมสินค้าที่ลบแล้ว */
  inUse: z.boolean(),
  options: z.array(detailOption),
})

const listItem = summary.extend({
  optionCount: z.number(),
  /** ไม่นับสินค้าที่ถูกลบ */
  productCount: z.number(),
})

const choice = z.object({
  value: z.string(),
  label: z.string(),
  data: z.object({
    id: z.string(),
    name: z.string(),
    options: z.array(option.pick({ id: true, name: true, code: true, colorHex: true })),
  }),
})

export const variantAttributeResponse = {
  list: z.object({
    data: z.array(listItem),
    meta: z.object({ total: z.number(), totalPages: z.number() }),
  }),
  /** POST ไม่ส่ง inUse */
  created: z.object({ data: summary.extend({ options: z.array(option) }) }),
  detail: z.object({ data: detail }),
  summary: z.object({ data: summary }),
  options: z.object({ data: z.array(choice) }),
}

export type DisplayTypeResponse = z.infer<typeof type>
export type OptionResponse = z.infer<typeof option>
export type VariantAttributeResponse = z.infer<typeof variantAttributeResponse.created>["data"]
export type VariantAttributeDetailResponse = z.infer<typeof detail>
export type ListItemResponse = z.infer<typeof listItem>
