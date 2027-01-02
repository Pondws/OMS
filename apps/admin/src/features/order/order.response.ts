import { z } from "zod"

import { paymentResponse } from "@/features/payment"

// ค่าทั้งหมดต้องตรงกับ enum ใน schema.prisma และ ORDER_VIEWS, ORDER_PAYMENT_STATUSES ของ API
export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "IN_PRODUCTION",
  "READY",
  "COMPLETED",
  "CANCELLED",
] as const
export const ORDER_PAYMENT_STATUSES = ["UNPAID", "PARTIAL", "PAID", "REFUNDED"] as const
export const ORDER_FULFILLMENTS = ["PICKUP", "DELIVERY"] as const
export const ORDER_CHANNELS = ["STORE", "PHONE", "LINE", "FACEBOOK", "INSTAGRAM", "OTHER"] as const
export const ORDER_ACTIVITY_TYPES = [
  "CREATED",
  "NOTE",
  "STATUS_CHANGED",
  "EDITED",
  "STOCK_SKIPPED",
  "PAYMENT_RECEIVED",
  "PAYMENT_CONFIRMED",
  "PAYMENT_REJECTED",
  "PAYMENT_REFUNDED",
  "PAYMENT_VOIDED",
] as const
export const ORDER_VIEWS = [
  "all",
  "pending",
  "dueToday",
  "outstanding",
  "toReturn",
  "inProduction",
  "completed",
] as const

const status = z.enum(ORDER_STATUSES)
const paymentStatus = z.enum(ORDER_PAYMENT_STATUSES)
const fulfillment = z.enum(ORDER_FULFILLMENTS)
const dateTime = z.iso.datetime()
/** จำนวนเงินเป็นข้อความทศนิยม 2 ตำแหน่งทุกช่อง */
const money = z.string()

const listItem = z.object({
  id: z.string(),
  number: z.number(),
  status,
  /** null = ลูกค้าหน้าร้านที่ไม่ได้บอกชื่อ หรือลูกค้าที่ถูกลบข้อมูลแล้ว */
  customerName: z.string().nullable(),
  fulfillment,
  dueAt: dateTime,
  createdAt: dateTime,
  total: money,
  paymentStatus,
  amountToReturn: money,
  firstItem: z
    .object({ name: z.string(), variantLabel: z.string().nullable(), quantity: z.number() })
    .nullable(),
  itemCount: z.number(),
})

const image = z.object({
  path: z.string(),
  /** ลิงก์อายุ 10 นาที เป็น null เมื่อ API สร้างลิงก์ไม่ได้ */
  url: z.string().nullable(),
  smallUrl: z.string().nullable(),
})

const item = z.object({
  id: z.string(),
  type: z.enum(["SKU", "CUSTOM", "SET"]),
  skuId: z.string().nullable(),
  setId: z.string().nullable(),
  name: z.string(),
  variantLabel: z.string().nullable(),
  skuCode: z.string().nullable(),
  details: z.string().nullable(),
  cakeMessage: z.string().nullable(),
  unitPrice: money,
  quantity: z.number(),
  /** ของที่เลือกในเซ็ต ว่างเมื่อไม่ใช่เซ็ต */
  components: z.array(
    z.object({
      skuId: z.string(),
      /** สต็อกหักยอดจองของออเดอร์อื่น null = ออเดอร์ที่แก้ไม่ได้ */
      available: z.number().nullable(),
      /** null = ของตายตัว */
      groupName: z.string().nullable(),
      name: z.string(),
      variantLabel: z.string().nullable(),
      /** ต่อ 1 เซ็ต */
      quantity: z.number(),
      /** ต่อชิ้น รวมอยู่ใน `unitPrice` แล้ว */
      extraPrice: money,
    }),
  ),
  /** ข้อมูลสำหรับแก้สินค้าหรือเซ็ตนี้ null = เค้กสั่งทำ หรือออเดอร์ที่แก้ไม่ได้ */
  sale: z
    .object({
      /** สต็อกหักยอดจองของออเดอร์อื่น เซ็ตนับเป็นจำนวนเซ็ต */
      available: z.number(),
      /** มี = ไม่ได้ขายแล้ว เพิ่มจำนวนเกินนี้ไม่ได้ */
      maxQuantity: z.number().nullable(),
      /** เปลี่ยนของในเซ็ตได้ สินค้าเดี่ยวเป็น false เสมอ */
      canChange: z.boolean(),
    })
    .nullable(),
  lineTotal: money,
  images: z.array(image),
})

const activity = z.object({
  id: z.string(),
  type: z.enum(ORDER_ACTIVITY_TYPES),
  fromStatus: status.nullable(),
  toStatus: status.nullable(),
  note: z.string().nullable(),
  createdAt: dateTime,
  createdBy: z.object({ id: z.string(), name: z.string() }).nullable(),
  /** null = ไม่ใช่เรื่องเงิน */
  payment: paymentResponse.summary.nullable(),
})

export const ORDER_STOCK_CHOICES = ["RETURN", "DAMAGED"] as const

/** กฎทั้งหมดอยู่ใน API หน้าเว็บแสดงตามที่ได้รับ */
const statusStep = z.object({
  to: status,
  kind: z.enum(["FORWARD", "BACK", "CANCEL"]),
  isPrimary: z.boolean(),
  isAllowed: z.boolean(),
  /** เหตุผลที่ยังทำไม่ได้ */
  blockers: z.array(z.string()),
  notices: z.array(z.string()),
  needs: z.array(z.enum(["REASON", "STOCK_CHOICE"])),
  /** เงินที่ต้องคืนลูกค้าหลังยกเลิก ขั้นอื่นเป็น null */
  amountToReturn: money.nullable(),
})

const detail = z.object({
  id: z.string(),
  number: z.number(),
  status,
  channel: z.enum(ORDER_CHANNELS),
  fulfillment,
  dueAt: dateTime,
  createdAt: dateTime,
  updatedAt: dateTime,
  /** null = ลูกค้าหน้าร้าน ส่วน allergies เป็นข้อมูลของลูกค้าตอนนี้ ไม่ใช่ตอนสั่ง */
  customer: z
    .object({ id: z.string(), allergies: z.string().nullable(), isDeleted: z.boolean() })
    .nullable(),
  customerName: z.string().nullable(),
  customerPhone: z.string().nullable(),
  recipientName: z.string().nullable(),
  recipientPhone: z.string().nullable(),
  address: z.string().nullable(),
  postalCode: z.string().nullable(),
  allergyNote: z.string().nullable(),
  instructions: z.string().nullable(),
  money: paymentResponse.orderMoney.extend({
    itemsTotal: money,
    discount: money,
    discountReason: z.string().nullable(),
    deliveryFee: money,
    total: money,
    paymentStatus,
    depositRequired: money,
    /** ยอดที่ยังขาดของออเดอร์ที่ยืนยันแล้ว เช่น แก้จนยอดรวมเพิ่ม */
    depositMissing: money,
  }),
  /** null = แก้ไม่ได้อีกแล้ว */
  editing: z.object({ isAllowed: z.boolean(), blocker: z.string().nullable() }).nullable(),
  /** null = เลื่อนนัดไม่ได้อีกแล้ว */
  rescheduling: z.object({ isAllowed: z.boolean(), blocker: z.string().nullable() }).nullable(),
  /** null = ไม่มีอะไรให้ล้าง ส่วน canErase เป็น false เมื่อสิทธิ์ไม่ถึง */
  personalData: z.object({ canErase: z.boolean() }).nullable(),
  statusSteps: z.array(statusStep),
  items: z.array(item),
  /** ใหม่สุดก่อน */
  payments: z.array(paymentResponse.payment),
  /** ใหม่สุดก่อน */
  activities: z.array(activity),
})

const sellableSku = z.object({
  id: z.string(),
  sku: z.string(),
  productName: z.string(),
  variantLabel: z.string().nullable(),
  coverUrl: z.string().nullable(),
  price: money,
  stock: z.number(),
  /** จำนวนในออเดอร์ที่ยังไม่ได้ตัดสต็อก */
  reserved: z.number(),
})

const sellableSet = z.object({
  id: z.string(),
  name: z.string(),
  coverUrl: z.string().nullable(),
  price: money,
  /** ส่งกลับไปตอนบันทึก เพื่อยืนยันว่าราคาที่เห็นยังเป็นล่าสุด */
  updatedAt: dateTime,
  /** ประกอบได้ไม่เกินกี่เซ็ต เป็นเพดาน เพราะขึ้นกับของที่เลือก */
  available: z.number(),
  groups: z.array(
    z.object({
      id: z.string(),
      /** null = ของตายตัวที่ไม่ได้ตั้งชื่อ */
      name: z.string().nullable(),
      pickCount: z.number(),
      /** null = เลือกแบบเดิมซ้ำได้ไม่จำกัด */
      maxPerOption: z.number().nullable(),
      isFixed: z.boolean(),
      /** ไม่มีตัวที่ลบแล้ว */
      options: z.array(
        z.object({
          skuId: z.string(),
          productName: z.string(),
          variantLabel: z.string().nullable(),
          coverUrl: z.string().nullable(),
          extraPrice: money,
          defaultQuantity: z.number(),
          stock: z.number(),
          reserved: z.number(),
          isSellable: z.boolean(),
        }),
      ),
    }),
  ),
})

const refusedSku = z.object({
  /** ตำแหน่งในรายการที่ส่งไป */
  index: z.number(),
  skuId: z.string(),
  reason: z.enum(["PRICE_CHANGED", "INACTIVE", "DELETED", "NOT_FOUND"]),
  currentPrice: money.nullable(),
})

const refusedSet = z.discriminatedUnion("reason", [
  z.object({
    index: z.number(),
    setId: z.string(),
    reason: z.literal("SET_CHANGED"),
    /** null = ขายไม่ได้แล้ว */
    currentSet: sellableSet.nullable(),
  }),
  z.object({
    index: z.number(),
    setId: z.string(),
    reason: z.literal("OPTION_UNAVAILABLE"),
    skuIds: z.array(z.string()),
  }),
])

/** สินค้าหรือเซ็ตที่ทำให้สร้างหรือแก้ออเดอร์ไม่ได้ มากับ 409 */
const refusedItem = z.union([refusedSku, refusedSet])

const counts = z.object({
  all: z.number(),
  pending: z.number(),
  dueToday: z.number(),
  outstanding: z.number(),
  toReturn: z.number(),
  inProduction: z.number(),
  completed: z.number(),
  confirmed: z.number(),
  ready: z.number(),
  overdue: z.number(),
  outstandingAmount: money,
  toReturnAmount: money,
} satisfies Record<(typeof ORDER_VIEWS)[number], z.ZodNumber> & Record<string, z.ZodType>)

export const orderResponse = {
  list: z.object({
    data: z.array(listItem),
    meta: z.object({ total: z.number(), totalPages: z.number() }),
  }),
  counts: z.object({ data: counts }),
  detail: z.object({ data: detail }),
  activity: z.object({ data: activity }),
  /** ผลของการเปลี่ยนสถานะหรือแก้เนื้อหา */
  changed: z.object({ data: z.object({ id: z.string(), status, updatedAt: dateTime }) }),
  rescheduled: z.object({
    data: z.object({ id: z.string(), status, dueAt: dateTime, updatedAt: dateTime }),
  }),
  created: z.object({ data: z.object({ id: z.string(), number: z.number() }) }),
  sellableSkus: z.object({ data: z.array(sellableSku) }),
  sellableSets: z.object({ data: z.array(sellableSet) }),
  sellableSet: z.object({ data: sellableSet }),
  refused: z.object({ data: z.object({ items: z.array(refusedItem) }) }),
  files: z.object({ data: z.array(z.object({ url: z.string(), path: z.string() })) }),
}

export type CountsResponse = z.infer<typeof counts>
export type ListItemResponse = z.infer<typeof listItem>
export type DetailResponse = z.infer<typeof detail>
export type SellableSkuResponse = z.infer<typeof sellableSku>
export type SellableSetResponse = z.infer<typeof sellableSet>
export type RefusedSkuResponse = z.infer<typeof refusedSku>
export type RefusedSetResponse = z.infer<typeof refusedSet>
