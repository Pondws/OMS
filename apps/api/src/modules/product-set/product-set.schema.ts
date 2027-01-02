import { z } from "zod"

import { listQuerySchema } from "../../shared/schemas/list-query"
import { moneySchema, positiveMoneySchema } from "../../shared/schemas/money"
import { multilineTextSchema, requiredTextSchema, textSchema } from "../../shared/schemas/text"
import { imagePathSchema } from "../upload-image/upload-image.schema"
import { canFill } from "./product-set.rules"

const MAX_GROUPS = 10
const MAX_OPTIONS = 50
const MAX_PICK = 99

const statusSchema = z.enum(["ACTIVE", "INACTIVE"])

const optionSchema = z.strictObject({
  // id ในฐานข้อมูลเป็นตัวพิมพ์เล็ก ต้องแปลงก่อนตรวจว่าซ้ำ
  skuId: z.uuid("เลือกสินค้า").toLowerCase(),
  extraPrice: moneySchema,
  defaultQuantity: z.number().int().min(0, "จำนวนเริ่มต้นต้องไม่ติดลบ").max(MAX_PICK),
})

const groupSchema = z.strictObject({
  name: requiredTextSchema("กรุณากรอกชื่อกลุ่ม").max(100).nullable(),
  pickCount: z
    .number()
    .int()
    .min(1, "ต้องเลือกอย่างน้อย 1 ชิ้น")
    .max(MAX_PICK, `เลือกได้ไม่เกิน ${MAX_PICK} ชิ้น`),
  /** null = เลือกแบบเดิมซ้ำได้ไม่จำกัด */
  maxPerOption: z.number().int().min(1, "ต้องเลือกแบบเดิมได้อย่างน้อย 1 ชิ้น").nullable(),
  options: z.array(optionSchema).min(1, "ต้องมีสินค้าอย่างน้อย 1 รายการ"),
})

// ทุกช่องต้องส่งมา เพราะการแก้ไขแทนที่ทั้งเซ็ต ถ้าลืมส่งต้องไม่กลายเป็นการล้างค่า
const setFields = z.strictObject({
  name: requiredTextSchema("กรุณากรอกชื่อเซ็ต").max(200),
  description: multilineTextSchema()
    .max(5000)
    .nullable()
    .transform((value) => value || null),
  imagePath: imagePathSchema("product-sets").nullable(),
  price: positiveMoneySchema,
  status: statusSchema,
  groups: z.array(groupSchema).min(1, "ต้องมีของในเซ็ต").max(MAX_GROUPS, `มีได้ไม่เกิน ${MAX_GROUPS} กลุ่ม`),
})

type GroupInput = z.infer<typeof groupSchema>
type AddIssue = (path: (string | number)[], message: string) => void

const checkDefaults = ({ pickCount, maxPerOption, options }: GroupInput, issue: AddIssue) => {
  const total = options.reduce((sum, { defaultQuantity }) => sum + defaultQuantity, 0)
  if (total > 0 && total !== pickCount) {
    issue(["options"], `จำนวนเริ่มต้นรวมต้องเท่ากับ ${pickCount} ชิ้น`)
  }
  options.forEach(({ defaultQuantity }, index) => {
    if (maxPerOption !== null && defaultQuantity > maxPerOption) {
      issue(["options", index, "defaultQuantity"], `เลือกแบบเดิมได้ไม่เกิน ${maxPerOption} ชิ้น`)
    }
  })
}

const checkGroup = (group: GroupInput, issue: AddIssue) => {
  const { name, pickCount, maxPerOption, options } = group
  if (options.length > 1 && name === null) {
    issue(["name"], "กลุ่มที่มีให้เลือกหลายรายการต้องมีชื่อ")
  }
  if (options.length === 1 && Number(options[0].extraPrice) > 0) {
    issue(["options", 0, "extraPrice"], "ของตายตัวบวกราคาไม่ได้")
  }

  if (maxPerOption !== null && maxPerOption > pickCount) {
    issue(["maxPerOption"], "ต้องไม่เกินจำนวนที่ต้องเลือก")
  } else if (!canFill(group, options.length)) {
    issue(["maxPerOption"], "ตัวเลือกไม่พอให้เลือกครบ เพิ่มตัวเลือกหรือให้เลือกซ้ำได้มากขึ้น")
  }

  const skuIds = new Set<string>()
  options.forEach(({ skuId }, index) => {
    if (skuIds.has(skuId)) issue(["options", index, "skuId"], "สินค้าซ้ำในกลุ่ม")
    skuIds.add(skuId)
  })
  checkDefaults(group, issue)
}

const checkGroups = ({ groups }: { groups: GroupInput[] }, ctx: z.RefinementCtx) => {
  const issue: AddIssue = (path, message) =>
    ctx.addIssue({ code: "custom", path: ["groups", ...path], message })

  if (groups.reduce((sum, { pickCount }) => sum + pickCount, 0) < 2) {
    issue([], "ในเซ็ตต้องมีของรวมอย่างน้อย 2 ชิ้น")
  }
  if (groups.reduce((sum, { options }) => sum + options.length, 0) > MAX_OPTIONS) {
    issue([], `ตัวเลือกรวมกันได้ไม่เกิน ${MAX_OPTIONS} แถว`)
  }

  const names = new Set<string>()
  groups.forEach((group, index) => {
    checkGroup(group, (path, message) => issue([index, ...path], message))

    const name = group.name?.toLowerCase()
    if (!name) return
    if (names.has(name)) issue([index, "name"], "ชื่อกลุ่มซ้ำกัน")
    names.add(name)
  })
}

export const productSetSchema = {
  create: setFields.superRefine(checkGroups),
  update: setFields
    .extend({
      /** ค่าที่ได้ตอนโหลด ใช้ตรวจว่ามีคนแก้ไปก่อนหรือไม่ */
      updatedAt: z.iso.datetime().transform((value) => new Date(value)),
    })
    .superRefine(checkGroups),
  get: listQuerySchema.pick({ page: true, limit: true }).extend({
    search: textSchema().max(200).optional(),
    status: statusSchema.optional(),
  }),
}

export type CreateProductSet = z.infer<typeof productSetSchema.create>
export type UpdateProductSet = z.infer<typeof productSetSchema.update>
export type GetProductSets = z.infer<typeof productSetSchema.get>
