import { z } from "zod"

import { Helper } from "@/lib/helper-function"
import { isMoney, toSatang } from "@/lib/satang"
import { multilineTextSchema, requiredTextSchema, textSchema } from "@/lib/text-schema"

import { MAX_GROUPS, MAX_OPTIONS, MAX_PICK, SET_LENGTH } from "./product-set.const"
import { canFill, getDefaults, getPickRule, toCount } from "./product-set.rules"

const MONEY_MESSAGE = "รูปแบบราคาไม่ถูกต้อง"

const optionSchema = z.object({
  skuId: z.string(),
  sku: z.string(),
  productName: z.string(),
  variantLabel: z.string().nullable(),
  coverUrl: z.string().nullable(),
  price: z.string(),
  stock: z.number(),
  reserved: z.number(),
  unavailableReason: z.enum(["INACTIVE", "DELETED"]).nullable(),
  /** ว่าง = ไม่บวก */
  extraPrice: z
    .string()
    .trim()
    .refine((value) => !value || isMoney(value), MONEY_MESSAGE),
  /** ว่าง = 0 */
  defaultQuantity: z.string(),
})

const groupSchema = z.object({
  /** FIXED = ของตายตัว มีสินค้าเดียว CHOICE = ให้ลูกค้าเลือก */
  kind: z.enum(["FIXED", "CHOICE"]),
  name: textSchema().max(SET_LENGTH.groupName, `ชื่อยาวได้ไม่เกิน ${SET_LENGTH.groupName} ตัวอักษร`),
  pickCount: z.string().refine((value) => {
    const count = toCount(value)
    return count >= 1 && count <= MAX_PICK
  }, `กรอกจำนวน 1–${MAX_PICK} ชิ้น`),
  canRepeat: z.boolean(),
  /** ว่าง = ซ้ำได้ไม่จำกัด */
  maxPerOption: z.string(),
  options: z.array(optionSchema),
})

export type SetOptionValues = z.infer<typeof optionSchema>
export type SetGroupValues = z.infer<typeof groupSchema>

type AddIssue = (path: (string | number)[], message: string) => void

const groupName = requiredTextSchema("กรุณากรอกชื่อกลุ่ม")

const checkOptions = ({ options }: SetGroupValues, issue: AddIssue) => {
  Helper.findDuplicateIndexes(options.map(({ skuId }) => skuId)).forEach((index) =>
    issue(["options", index, "skuId"], "สินค้าซ้ำในกลุ่ม"),
  )
  options.forEach(({ productName, unavailableReason }, index) => {
    if (unavailableReason === "DELETED") {
      issue(["options", index, "skuId"], `"${productName}" ถูกลบแล้ว กรุณาเอาออกจากเซ็ต`)
    }
  })
}

const checkPicks = (group: SetGroupValues, issue: AddIssue) => {
  const { pickCount, maxPerOption } = getPickRule(group)
  const { length } = group.options
  if (pickCount < 1) return
  if (maxPerOption !== null) {
    if (maxPerOption < 1) return issue(["maxPerOption"], "ต้องซ้ำได้อย่างน้อย 1 ชิ้น")
    if (maxPerOption > pickCount) return issue(["maxPerOption"], "ต้องไม่เกินจำนวนที่ต้องเลือก")
    if (!canFill({ pickCount, maxPerOption }, length)) {
      const needed = Math.ceil(pickCount / maxPerOption)
      return issue(
        ["maxPerOption"],
        `ตัวเลือกไม่พอให้เลือกครบ ${pickCount} ชิ้น ต้องมีอย่างน้อย ${needed} ตัวเลือก ตอนนี้มี ${length}`,
      )
    }
  }

  const defaults = getDefaults(group)
  const total = defaults.reduce((sum, quantity) => sum + quantity, 0)
  if (total > 0 && total !== pickCount) {
    issue(["options"], `จำนวนเริ่มต้นรวมต้องเท่ากับ ${pickCount} ชิ้น หรือเว้นว่างทั้งหมด ตอนนี้รวม ${total}`)
  }
  defaults.forEach((quantity, index) => {
    if (maxPerOption !== null && quantity > maxPerOption) {
      issue(["options", index, "defaultQuantity"], `ไม่เกิน ${maxPerOption} ชิ้น`)
    }
  })
}

const checkGroup = (group: SetGroupValues, issue: AddIssue) => {
  checkOptions(group, issue)
  if (group.kind === "FIXED") {
    if (!group.options.length) issue(["options"], "กรุณาเลือกสินค้า")
    return
  }

  const name = groupName.safeParse(group.name)
  if (!name.success) issue(["name"], name.error.issues[0].message)
  if (group.options.length < 2) {
    issue(["options"], 'ต้องมีอย่างน้อย 2 ตัวเลือก ถ้ามีอย่างเดียวให้ใช้ "เพิ่มของตายตัว"')
    return
  }
  checkPicks(group, issue)
}

export const productSetSchema = z
  .object({
    name: requiredTextSchema("กรุณากรอกชื่อเซ็ต").max(
      SET_LENGTH.name,
      `ชื่อยาวได้ไม่เกิน ${SET_LENGTH.name} ตัวอักษร`,
    ),
    description: multilineTextSchema().max(
      SET_LENGTH.description,
      `คำอธิบายยาวได้ไม่เกิน ${SET_LENGTH.description.toLocaleString()} ตัวอักษร`,
    ),
    image: z.object({ path: z.string(), url: z.string() }).nullable(),
    price: z
      .string()
      .trim()
      .superRefine((value, ctx) => {
        const issue = (message: string) => ctx.addIssue({ code: "custom", message })
        if (!value) issue("กรุณากรอกราคาเซ็ต")
        else if (!isMoney(value)) issue(MONEY_MESSAGE)
        else if (toSatang(value) === BigInt(0)) issue("ราคาต้องมากกว่า 0")
      }),
    status: z.enum(["ACTIVE", "INACTIVE"]),
    /** มีเฉพาะตอนแก้ไข เป็นค่าที่ได้ตอนโหลด */
    updatedAt: z.string().optional(),
    groups: z.array(groupSchema),
  })
  .superRefine(({ groups }, ctx) => {
    const issue: AddIssue = (path, message) =>
      ctx.addIssue({ code: "custom", path: ["groups", ...path], message })

    const pieces = groups.reduce((sum, { pickCount }) => sum + toCount(pickCount), 0)
    const optionCount = groups.reduce((sum, { options }) => sum + options.length, 0)
    if (!groups.length) issue([], "ต้องมีของในเซ็ต")
    else if (groups.length > MAX_GROUPS) issue([], `มีได้ไม่เกิน ${MAX_GROUPS} กลุ่ม`)
    else if (optionCount > MAX_OPTIONS) {
      issue([], `ตัวเลือกรวมกันได้ไม่เกิน ${MAX_OPTIONS} รายการ`)
    } else if (pieces === 1) issue([], "ในเซ็ตต้องมีของรวมอย่างน้อย 2 ชิ้น")

    groups.forEach((group, index) =>
      checkGroup(group, (path, message) => issue([index, ...path], message)),
    )
    Helper.findDuplicateIndexes(
      groups.map(({ kind, name }) => (kind === "CHOICE" ? name : "")),
    ).forEach((index) => issue([index, "name"], "ชื่อกลุ่มซ้ำกัน"))
  })

export type ProductSetFormValues = z.infer<typeof productSetSchema>

export const DEFAULT_VALUES: ProductSetFormValues = {
  name: "",
  description: "",
  image: null,
  price: "",
  status: "ACTIVE",
  groups: [],
}

export const newGroup = (kind: SetGroupValues["kind"]): SetGroupValues => ({
  kind,
  name: "",
  pickCount: "1",
  canRepeat: true,
  maxPerOption: "",
  options: [],
})
