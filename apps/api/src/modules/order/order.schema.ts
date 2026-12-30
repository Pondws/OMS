import { z } from "zod"

import { OrderChannel, OrderFulfillment, OrderStatus } from "../../../generated/prisma/client"
import { checkDateRange, listQuerySchema } from "../../shared/schemas/list-query"
import { moneySchema } from "../../shared/schemas/money"
import { multilineTextSchema, requiredTextSchema, textSchema } from "../../shared/schemas/text"
import { thaiDaySchema } from "../../shared/schemas/thai-day"
import { customerSchema, optional, optionalPhoneSchema } from "../customer/customer.schema"
import { orderFilePathSchema } from "../order-files/order-files.schema"
import { reasonSchema, receiptSchema } from "../payment/payment.schema"
import { ORDER_PAYMENT_STATUSES } from "./order.money"

/** ใช้เป็นทั้งค่าของ `view` ในรายการและชื่อช่องใน counts */
export const ORDER_VIEWS = [
  "all",
  "pending",
  "dueToday",
  "outstanding",
  "inProduction",
  "completed",
] as const
export type OrderView = (typeof ORDER_VIEWS)[number]

export const ORDER_SORTS = ["dueAt", "dueAtDesc"] as const

const MAX_ITEMS = 50
const MAX_ITEM_QUANTITY = 10_000
const MAX_ITEM_IMAGES = 10

const quantitySchema = z.number().int().min(1, "จำนวนต้องมากกว่า 0").max(MAX_ITEM_QUANTITY)

const itemSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("SKU"),
    // id ในฐานข้อมูลเป็นตัวพิมพ์เล็ก ต้องแปลงก่อนจับคู่กับ SKU ที่อ่านมา
    skuId: z.uuid().toLowerCase(),
    unitPrice: moneySchema,
    quantity: quantitySchema,
  }),
  z.strictObject({
    type: z.literal("CUSTOM"),
    name: requiredTextSchema("กรุณากรอกชื่อเค้ก").max(200),
    details: optional(multilineTextSchema().max(1000)),
    cakeMessage: optional(multilineTextSchema().max(200)),
    unitPrice: moneySchema,
    quantity: quantitySchema,
    imagePaths: z.array(orderFilePathSchema("references")).max(MAX_ITEM_IMAGES).default([]),
  }),
])

const orderFields = z.strictObject({
  requestId: z.uuid(),
  channel: z.enum(OrderChannel),
  dueAt: z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .refine((date) => date.getTime() < Date.UTC(2101, 0), "วันรับต้องไม่เกินปี 2100"),
  items: z.array(itemSchema).min(1, "ต้องมีอย่างน้อย 1 รายการ").max(MAX_ITEMS),
  discount: moneySchema.default("0"),
  discountReason: optional(textSchema().max(200)),
  allergyNote: optional(multilineTextSchema().max(500)),
  instructions: optional(multilineTextSchema().max(300)),
  /** ไม่ส่ง = ยังไม่ชำระ */
  payment: receiptSchema.optional(),
})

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

const createOrderSchema = z
  .discriminatedUnion("fulfillment", [
    orderFields.extend({
      fulfillment: z.literal("PICKUP"),
      customerId: z.uuid().nullable().optional(),
      customerName: optional(textSchema().max(200)),
      customerPhone: optionalPhoneSchema,
    }),
    orderFields.extend({
      fulfillment: z.literal("DELIVERY"),
      customerId: z.uuid({
        error: ({ input }) => (input == null ? "ลูกค้าหน้าร้านเลือกจัดส่งไม่ได้ กรุณาเลือกลูกค้า" : undefined),
      }),
      ...customerSchema.address.omit({ label: true }).shape,
      deliveryFee: moneySchema.default("0"),
    }),
  ])
  .superRefine((order, ctx) => {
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
    const paths = order.items.flatMap((item) => (item.type === "CUSTOM" ? item.imagePaths : []))
    if (new Set(paths).size !== paths.length) issue("items", "ใช้รูปเดียวกันซ้ำไม่ได้")
  })

export const orderSchema = {
  get: listQuerySchema
    .pick({ page: true, limit: true })
    .extend({
      search: textSchema().max(200).optional(),
      view: z.enum(ORDER_VIEWS).default("all"),
      sort: z.enum(ORDER_SORTS).default("dueAt"),
      status: z.enum(OrderStatus).optional(),
      paymentStatus: z.enum(ORDER_PAYMENT_STATUSES).optional(),
      fulfillment: z.enum(OrderFulfillment).optional(),
      customerId: z.uuid().optional(),
      startDate: thaiDaySchema.optional(),
      endDate: thaiDaySchema.optional(),
    })
    .superRefine(checkDateRange),
  create: createOrderSchema,
  note: z.strictObject({
    note: multilineTextSchema().min(1, "กรุณากรอกบันทึก").max(1000),
  }),
  changeStatus: changeStatusSchema,
}

export type GetOrders = z.infer<typeof orderSchema.get>
export type CreateOrder = z.infer<typeof orderSchema.create>
export type CreateOrderNote = z.infer<typeof orderSchema.note>
export type ChangeOrderStatus = z.infer<typeof orderSchema.changeStatus>
export type OrderItemInput = CreateOrder["items"][number]
