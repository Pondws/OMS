import { toNestErrors } from "@hookform/resolvers"
import type { FieldErrors, Resolver } from "react-hook-form"
import { z } from "zod"

import { isPhone, stripPhone } from "@/features/customer"
import { checkReceipt } from "@/features/payment"
import { toThaiDay } from "@/lib/day"
import { isMoney, toSatang } from "@/lib/satang"
import { multilineTextSchema, requiredTextSchema, textSchema } from "@/lib/text-schema"

import { getSkuUses, parseQuantity } from "./order-form.items"
import { getFormReceipt, RECEIPT_FIELDS } from "./order-form.payment"
import { isDueSame, type SavedOrder } from "./order-form.saved"
import { getOrderSummary } from "./order-form.summary"
import {
  ORDER_STEPS,
  type OrderFormItem,
  type OrderFormValues,
  type OrderStepId,
} from "./order-form.values"
import { MAX_ITEMS, MAX_ORDER_SKUS, MAX_QUANTITY, MAX_REFERENCE_IMAGES } from "./order.const"

export type OrderFormContext = {
  canReceiveLess?: boolean
  /** มี = กำลังแก้ออเดอร์เดิม ซึ่งไม่มีการรับเงิน */
  saved?: SavedOrder
}

export type FormIssue = { path: string; message: string }

const LAST_DAY = "2100-12-31"

const tooLong = (max: number) => `ยาวได้ไม่เกิน ${max.toLocaleString()} ตัวอักษร`

const moneySchema = (requiredMessage: string) =>
  z
    .string()
    .trim()
    .min(1, { error: requiredMessage, abort: true })
    .refine(isMoney, "กรอกเป็นตัวเลข ทศนิยมไม่เกิน 2 ตำแหน่ง")

const quantitySchema = z.string().refine((text) => {
  const quantity = parseQuantity(text)
  return quantity >= 1 && quantity <= MAX_QUANTITY
}, `จำนวนต้องเป็น 1–${MAX_QUANTITY.toLocaleString()}`)

const optionalPhoneSchema = z
  .string()
  .refine((text) => !stripPhone(text) || isPhone(stripPhone(text)), "เบอร์โทรต้องเป็นตัวเลข 9–10 หลัก")

// ความยาวต้องตรงกับ order.schema.ts ของ API
export const ORDER_LENGTH = {
  walkInName: 200,
  allergyNote: 500,
  instructions: 300,
  discountReason: 200,
}
export const CUSTOM_CAKE_LENGTH = { name: 200, details: 1000, cakeMessage: 200 }

const nameSchema = textSchema().max(ORDER_LENGTH.walkInName, tooLong(ORDER_LENGTH.walkInName))
const allergyNoteSchema = multilineTextSchema().max(
  ORDER_LENGTH.allergyNote,
  tooLong(ORDER_LENGTH.allergyNote),
)
const instructionsSchema = multilineTextSchema().max(
  ORDER_LENGTH.instructions,
  tooLong(ORDER_LENGTH.instructions),
)
const discountReasonSchema = requiredTextSchema("กรุณากรอกเหตุผลของส่วนลด").max(
  ORDER_LENGTH.discountReason,
  tooLong(ORDER_LENGTH.discountReason),
)
const deliveryFeeSchema = moneySchema("กรุณากรอกค่าส่ง ถ้าส่งฟรีให้ใส่ 0")
const discountSchema = moneySchema("กรุณากรอกส่วนลด")

export const customCakeSchema = z.object({
  name: requiredTextSchema("กรุณากรอกชื่อเค้ก").max(
    CUSTOM_CAKE_LENGTH.name,
    tooLong(CUSTOM_CAKE_LENGTH.name),
  ),
  details: multilineTextSchema().max(
    CUSTOM_CAKE_LENGTH.details,
    tooLong(CUSTOM_CAKE_LENGTH.details),
  ),
  cakeMessage: multilineTextSchema().max(
    CUSTOM_CAKE_LENGTH.cakeMessage,
    tooLong(CUSTOM_CAKE_LENGTH.cakeMessage),
  ),
  unitPrice: moneySchema("กรุณากรอกราคา"),
  quantity: quantitySchema,
  images: z
    .array(z.object({ path: z.string(), url: z.string().nullable() }))
    .max(MAX_REFERENCE_IMAGES),
})

export type CustomCakeValues = z.infer<typeof customCakeSchema>

const check = (path: string, value: unknown, schema: z.ZodType): FormIssue[] => {
  const message = schema.safeParse(value).error?.issues[0].message
  return message ? [{ path, message }] : []
}

const when = (condition: boolean, path: string, message: string): FormIssue[] =>
  condition ? [{ path, message }] : []

const checkCustomer = (values: OrderFormValues) => [
  ...(values.customerType === "WALK_IN"
    ? [
        ...check("walkInName", values.walkInName, nameSchema),
        ...check("walkInPhone", values.walkInPhone, optionalPhoneSchema),
      ]
    : when(!values.customerId, "customerId", "เลือกลูกค้า หรือเปลี่ยนเป็นลูกค้าหน้าร้าน")),
  ...when(!values.channel, "channel", "เลือกช่องทางที่สั่ง"),
  ...check("allergyNote", values.allergyNote, allergyNoteSchema),
]

export const getMaxQuantityText = ({ type }: Pick<OrderFormItem, "type">, max: number) =>
  type === "SAVED_SET"
    ? `เซ็ตนี้หรือของข้างในไม่ได้ขายแล้ว เก็บไว้หรือลดได้ แต่เพิ่มเกิน ${max.toLocaleString()} เซ็ตไม่ได้`
    : `สินค้านี้ไม่ได้ขายแล้ว เก็บไว้หรือลดได้ แต่เพิ่มเกิน ${max.toLocaleString()} ชิ้นไม่ได้`

/** จำนวนสูงสุดของสินค้าหรือเซ็ตเดิมที่ไม่ได้ขายแล้ว */
export const getMaxQuantity = (item: OrderFormItem) =>
  item.type === "SKU" || item.type === "SAVED_SET" ? (item.saved?.maxQuantity ?? null) : null

const checkMaxQuantity = (item: OrderFormItem, index: number) => {
  const max = getMaxQuantity(item)
  if (max === null) return []
  return when(
    parseQuantity(item.quantity) > max,
    `items.${index}.quantity`,
    getMaxQuantityText(item, max),
  )
}

const checkItems = (values: OrderFormValues) => {
  const { items } = values
  // ยอดที่ฐานข้อมูลเก็บได้มีจำนวนหลักสูงสุดเท่ากับราคาที่กรอกได้
  const isTooExpensive = !isMoney(getOrderSummary(values).itemsTotal)
  const skuCount = new Set(items.flatMap(getSkuUses).map(({ skuId }) => skuId)).size

  return [
    ...when(items.length === 0, "items", "เพิ่มสินค้า เซ็ต หรือเค้กสั่งทำอย่างน้อย 1 รายการ"),
    ...when(items.length > MAX_ITEMS, "items", `ใส่ได้ไม่เกิน ${MAX_ITEMS} รายการ`),
    ...when(
      items.length <= MAX_ITEMS && skuCount > MAX_ORDER_SKUS,
      "items",
      `1 ออเดอร์มีสินค้าไม่ซ้ำกันได้ไม่เกิน ${MAX_ORDER_SKUS} แบบ รวมของในเซ็ต`,
    ),
    ...when(isTooExpensive, "items", "ยอดรวมสูงเกินกว่าที่ระบบรองรับ"),
    ...items.flatMap((item, index) => [
      ...check(`items.${index}.quantity`, item.quantity, quantitySchema),
      ...checkMaxQuantity(item, index),
      ...when(
        (item.type === "SKU" || item.type === "SET") && item.refusal !== null,
        `items.${index}.refusal`,
        "ตรวจสอบรายการนี้ก่อน",
      ),
    ]),
    ...check("instructions", values.instructions, instructionsSchema),
  ]
}

const checkDueDay = (day: string, now: number) => {
  if (!day) return when(true, "dueDay", "เลือกวันรับ")
  if (day < toThaiDay(now)) return when(true, "dueDay", "วันรับต้องไม่ก่อนวันนี้")
  return when(day > LAST_DAY, "dueDay", "วันรับต้องไม่เกินปี 2100")
}

const checkFulfillment = (values: OrderFormValues, now: number, saved?: SavedOrder) => {
  const isDelivery = values.fulfillment === "DELIVERY"
  const isWalkIn = values.customerType === "WALK_IN"

  return [
    ...(saved && isDueSame(values, saved) ? [] : checkDueDay(values.dueDay, now)),
    ...when(!values.dueTime, "dueTime", "กรอกเวลารับ"),
    ...when(!values.fulfillment, "fulfillment", "เลือกวิธีรับ"),
    ...(isDelivery && isWalkIn
      ? when(true, "fulfillment", "ลูกค้าหน้าร้านเลือกจัดส่งไม่ได้")
      : isDelivery
        ? [
            ...when(!values.address, "address", "เลือกที่อยู่จัดส่ง หรือเพิ่มที่อยู่ใหม่"),
            ...check("deliveryFee", values.deliveryFee, deliveryFeeSchema),
          ]
        : []),
  ]
}

const checkPayment = (values: OrderFormValues, canReceiveLess: boolean): FormIssue[] => {
  const { total } = getOrderSummary(values)
  // ยอดรวมยังใช้ไม่ได้ ต้องแก้ส่วนลดก่อน
  if (total === null) return []
  if (!values.paymentChoice) return when(true, "paymentChoice", "เลือกว่าจะรับเงินตอนนี้หรือไม่")

  const form = getFormReceipt(values, canReceiveLess)
  if (!form) return []
  if (toSatang(total) === BigInt(0)) {
    return when(true, "paymentChoice", "ยอดรวมเป็น 0 บาท เลือกยังไม่ชำระ")
  }
  const errors = checkReceipt(form.receipt, form.limits)
  return (Object.keys(RECEIPT_FIELDS) as (keyof typeof RECEIPT_FIELDS)[]).flatMap((field) => {
    const message = errors[field]
    return message ? [{ path: RECEIPT_FIELDS[field], message }] : []
  })
}

const checkDiscount = (values: OrderFormValues) => {
  const discount = values.discount.trim()
  if (!discount) return []
  return [
    ...check("discount", discount, discountSchema),
    ...when(getOrderSummary(values).total === null, "discount", "ส่วนลดต้องไม่เกินราคารวมของรายการ"),
    ...(toSatang(discount) > 0
      ? check("discountReason", values.discountReason, discountReasonSchema)
      : []),
  ]
}

export const getStepIssues = (
  step: OrderStepId,
  values: OrderFormValues,
  now: number,
  { canReceiveLess = false, saved }: OrderFormContext = {},
): FormIssue[] => {
  switch (step) {
    case "customer":
      return checkCustomer(values)
    case "items":
      return checkItems(values)
    case "fulfillment":
      return checkFulfillment(values, now, saved)
    case "review":
      return [...checkDiscount(values), ...(saved ? [] : checkPayment(values, canReceiveLess))]
  }
}

export const findInvalidStep = (
  values: OrderFormValues,
  now: number,
  context?: OrderFormContext,
): OrderStepId | null =>
  ORDER_STEPS.find(({ id }) => getStepIssues(id, values, now, context).length > 0)?.id ?? null

/** ขั้นถัดไปหลังขั้นนี้ผ่านแล้ว */
export const getNextStep = (
  step: OrderStepId,
  values: OrderFormValues,
  now: number,
  hasReviewed: boolean,
  context?: OrderFormContext,
): OrderStepId => {
  if (hasReviewed) return findInvalidStep(values, now, context) ?? "review"
  const index = ORDER_STEPS.findIndex(({ id }) => id === step)
  return ORDER_STEPS[index + 1]?.id ?? "review"
}

/** ช่องที่ต้องตรวจเมื่อออกจากแต่ละขั้น */
export const STEP_FIELDS = {
  customer: ["customerId", "walkInName", "walkInPhone", "channel", "allergyNote"],
  items: ["items", "instructions"],
  fulfillment: ["dueDay", "dueTime", "fulfillment", "address", "deliveryFee"],
  review: [
    "discount",
    "discountReason",
    "paymentChoice",
    "paymentMethod",
    "depositAmount",
    "paymentSlip",
    "paymentReason",
  ],
} as const satisfies Record<OrderStepId, readonly (keyof OrderFormValues)[]>

/** ไม่ใช้ zodResolver เพราะ zod ข้ามเงื่อนไขข้ามช่องเมื่อมีช่องอื่นผิด จึงบอกช่องที่ขาดไม่ครบ */
export const orderFormResolver: Resolver<OrderFormValues, OrderFormContext> = (
  values,
  context,
  options,
) => {
  const issues = ORDER_STEPS.flatMap(({ id }) => getStepIssues(id, values, Date.now(), context))
  if (issues.length === 0) return { values, errors: {} }

  const errors: FieldErrors = {}
  for (const { path, message } of issues) errors[path] ??= { type: "custom", message }
  return { values: {}, errors: toNestErrors(errors, options) }
}
