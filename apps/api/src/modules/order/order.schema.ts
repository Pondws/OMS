import { z } from "zod"

import { OrderChannel, OrderFulfillment, OrderStatus } from "../../../generated/prisma/client"
import { checkDateRange, listQuerySchema } from "../../shared/schemas/list-query"
import { moneySchema } from "../../shared/schemas/money"
import { sortQuery } from "../../shared/schemas/sort-query"
import { multilineTextSchema, requiredTextSchema, textSchema } from "../../shared/schemas/text"
import { thaiDaySchema } from "../../shared/schemas/thai-day"
import { customerSchema, optional, optionalPhoneSchema } from "../customer/customer.schema"
import { orderFilePathSchema } from "../order-files/order-files.schema"
import { reasonSchema, receiptSchema } from "../payment/payment.schema"
import { ORDER_PAYMENT_STATUSES } from "./order.money"
import { orderSort } from "./order.sort"

/** ใช้เป็นทั้งค่าของ `view` ในรายการและชื่อช่องใน counts */
export const ORDER_VIEWS = [
  "all",
  "pending",
  "dueToday",
  "outstanding",
  "toReturn",
  "inProduction",
  "completed",
] as const
export type OrderView = (typeof ORDER_VIEWS)[number]

const MAX_ITEMS = 50
const MAX_ITEM_QUANTITY = 10_000
const MAX_ITEM_IMAGES = 10
// ต้องไม่น้อยกว่าที่ตั้งได้ใน product-set.schema.ts
const MAX_SET_GROUPS = 10
const MAX_SET_OPTIONS = 50
const MAX_SET_PICK = 99

const quantitySchema = z.number().int().min(1, "จำนวนต้องมากกว่า 0").max(MAX_ITEM_QUANTITY)

const skuItemSchema = z.strictObject({
  type: z.literal("SKU"),
  // id ในฐานข้อมูลเป็นตัวพิมพ์เล็ก ต้องแปลงก่อนจับคู่กับ SKU ที่อ่านมา
  skuId: z.uuid().toLowerCase(),
  unitPrice: moneySchema,
  quantity: quantitySchema,
})

const customItemSchema = z.strictObject({
  type: z.literal("CUSTOM"),
  name: requiredTextSchema("กรุณากรอกชื่อเค้ก").max(200),
  details: optional(multilineTextSchema().max(1000)),
  cakeMessage: optional(multilineTextSchema().max(200)),
  unitPrice: moneySchema,
  quantity: quantitySchema,
  imagePaths: z.array(orderFilePathSchema("references")).max(MAX_ITEM_IMAGES).default([]),
})

/** ไม่รับราคา เพราะ API คิดจากฐานข้อมูลเอง */
const setItemSchema = z.strictObject({
  type: z.literal("SET"),
  setId: z.uuid().toLowerCase(),
  /** เวอร์ชันของเซ็ตที่หน้าเว็บแสดงราคาอยู่ */
  setUpdatedAt: z.iso.datetime().transform((value) => new Date(value)),
  quantity: quantitySchema,
  /** เฉพาะกลุ่มที่มีหลายตัวเลือก ของตายตัว API เติมเอง */
  choices: z
    .array(
      z.strictObject({
        groupId: z.uuid().toLowerCase(),
        options: z
          .array(
            z.strictObject({
              skuId: z.uuid().toLowerCase(),
              quantity: z.number().int().min(1).max(MAX_SET_PICK),
            }),
          )
          .max(MAX_SET_OPTIONS),
      }),
    )
    .max(MAX_SET_GROUPS),
})

const itemSchema = z.discriminatedUnion("type", [skuItemSchema, customItemSchema, setItemSchema])

const editedItemSchema = z.discriminatedUnion("type", [
  skuItemSchema,
  /** สินค้าที่อยู่ในออเดอร์แล้ว ไม่รับราคา เพราะใช้ราคาเดิมเสมอ */
  z.strictObject({
    type: z.literal("SAVED_SKU"),
    id: z.uuid().toLowerCase(),
    quantity: quantitySchema,
  }),
  /** มี id = เปลี่ยนของในเซ็ตที่อยู่ในออเดอร์แล้ว ซึ่งคิดราคาใหม่จากเซ็ตล่าสุด */
  setItemSchema.extend({ id: z.uuid().toLowerCase().optional() }),
  /** เซ็ตที่อยู่ในออเดอร์แล้ว ใช้ของและราคาเดิมเสมอ */
  z.strictObject({
    type: z.literal("SAVED_SET"),
    id: z.uuid().toLowerCase(),
    quantity: quantitySchema,
  }),
  /** มี id = เค้กที่อยู่ในออเดอร์แล้ว */
  customItemSchema.extend({ id: z.uuid().toLowerCase().optional() }),
])

const dueAtSchema = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value))
  .refine((date) => date.getTime() < Date.UTC(2101, 0), "วันรับต้องไม่เกินปี 2100")

const contentFields = z.strictObject({
  channel: z.enum(OrderChannel),
  dueAt: dueAtSchema,
  discount: moneySchema.default("0"),
  discountReason: optional(textSchema().max(200)),
  allergyNote: optional(multilineTextSchema().max(500)),
  instructions: optional(multilineTextSchema().max(300)),
})

const createFields = contentFields.extend({
  requestId: z.uuid(),
  items: z.array(itemSchema).min(1, "ต้องมีอย่างน้อย 1 รายการ").max(MAX_ITEMS),
  /** ไม่ส่ง = ยังไม่ชำระ */
  payment: receiptSchema.optional(),
})

const updateFields = contentFields.extend({
  /** เวอร์ชันที่ฟอร์มโหลดมา */
  updatedAt: z.iso.datetime().transform((value) => new Date(value)),
  items: z.array(editedItemSchema).min(1, "ต้องมีอย่างน้อย 1 รายการ").max(MAX_ITEMS),
})

const pickupFields = {
  fulfillment: z.literal("PICKUP"),
  customerId: z.uuid().toLowerCase().nullable().optional(),
  customerName: optional(textSchema().max(200)),
  customerPhone: optionalPhoneSchema,
}

const deliveryFields = {
  fulfillment: z.literal("DELIVERY"),
  customerId: z
    .uuid({
      error: ({ input }) => (input == null ? "ลูกค้าหน้าร้านเลือกจัดส่งไม่ได้ กรุณาเลือกลูกค้า" : undefined),
    })
    .toLowerCase(),
  ...customerSchema.address.omit({ label: true }).shape,
  deliveryFee: moneySchema.default("0"),
}

const changeStatusSchema = z
  .strictObject({
    /** สถานะและเวอร์ชันที่หน้าเว็บแสดงอยู่ */
    from: z.enum(OrderStatus),
    updatedAt: z.iso.datetime().transform((value) => new Date(value)),
    to: z.enum(OrderStatus),
    reason: reasonSchema.optional(),
    /** ของที่ตัดสต็อกไปแล้วของออเดอร์ที่ยกเลิก */
    stock: z.enum(["RETURN", "DAMAGED"]).optional(),
  })
  .refine(({ to, stock }) => !stock || to === "CANCELLED", {
    path: ["stock"],
    message: "เลือกสต็อกได้เฉพาะตอนยกเลิก",
  })

type CheckedContent = {
  discount: string
  discountReason?: string | null
  fulfillment: OrderFulfillment
  customerId?: string | null
  customerName?: string | null
  customerPhone?: string | null
  items: { quantity: number; id?: string; imagePaths?: string[] }[]
}

const checkContent = (order: CheckedContent, ctx: z.RefinementCtx) => {
  const issue = (path: string, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message })

  if (Number(order.discount) > 0 && !order.discountReason) {
    issue("discountReason", "กรุณากรอกเหตุผลของส่วนลด")
  }
  if (order.fulfillment === "PICKUP" && order.customerId) {
    const message = "เลือกลูกค้าแล้ว ระบบใช้ชื่อและเบอร์ของลูกค้าเอง"
    if (order.customerName) issue("customerName", message)
    if (order.customerPhone) issue("customerPhone", message)
  }
  const paths = order.items.flatMap(({ imagePaths = [] }) => imagePaths)
  if (new Set(paths).size !== paths.length) issue("items", "ใช้รูปเดียวกันซ้ำไม่ได้")
  const ids = order.items.flatMap(({ id }) => id ?? [])
  if (new Set(ids).size !== ids.length) issue("items", "ส่งรายการเดิมซ้ำไม่ได้")
}

const createOrderSchema = z
  .discriminatedUnion("fulfillment", [
    createFields.extend(pickupFields),
    createFields.extend(deliveryFields),
  ])
  .superRefine(checkContent)

/** แทนที่เนื้อหาทั้งออเดอร์ ช่องที่ไม่ส่งมาจึงถูกล้าง */
const updateOrderSchema = z
  .discriminatedUnion("fulfillment", [
    updateFields.extend(pickupFields),
    updateFields.extend(deliveryFields),
  ])
  .superRefine(checkContent)

export const orderSchema = {
  get: listQuerySchema
    .pick({ page: true, limit: true })
    .extend({
      search: textSchema().max(200).optional(),
      view: z.enum(ORDER_VIEWS).default("all"),
      status: z.enum(OrderStatus).optional(),
      paymentStatus: z.enum(ORDER_PAYMENT_STATUSES).optional(),
      fulfillment: z.enum(OrderFulfillment).optional(),
      customerId: z.uuid().optional(),
      startDate: thaiDaySchema.optional(),
      endDate: thaiDaySchema.optional(),
    })
    .superRefine(checkDateRange)
    .and(sortQuery(orderSort)),
  schedule: z.object({ day: thaiDaySchema }),
  create: createOrderSchema,
  update: updateOrderSchema,
  note: z.strictObject({
    requestId: z.uuid(),
    note: multilineTextSchema().min(1, "กรุณากรอกบันทึก").max(1000),
    /** ลูกค้าที่หน้าเว็บแสดงอยู่ null = ลูกค้าหน้าร้าน */
    customerId: z.uuid().toLowerCase().nullable(),
  }),
  changeStatus: changeStatusSchema,
  reschedule: z.strictObject({
    /** เวอร์ชันที่หน้าเว็บแสดงอยู่ */
    updatedAt: z.iso.datetime().transform((value) => new Date(value)),
    dueAt: dueAtSchema,
    reason: reasonSchema,
  }),
  erase: z
    .strictObject({
      /** คนล้างเห็นแล้วว่าออเดอร์นี้ยังมีเงินค้าง */
      isOpenMoneyShown: z.boolean().default(false),
    })
    .prefault({}),
}

export type GetOrders = z.infer<typeof orderSchema.get>
export type GetSchedule = z.infer<typeof orderSchema.schedule>
export type CreateOrder = z.infer<typeof orderSchema.create>
export type UpdateOrder = z.infer<typeof orderSchema.update>
export type CreateOrderNote = z.infer<typeof orderSchema.note>
export type ChangeOrderStatus = z.infer<typeof orderSchema.changeStatus>
export type RescheduleOrder = z.infer<typeof orderSchema.reschedule>
export type EraseOrder = z.infer<typeof orderSchema.erase>
export type OrderItemInput = CreateOrder["items"][number]
export type SetItemInput = Extract<OrderItemInput, { type: "SET" }>
