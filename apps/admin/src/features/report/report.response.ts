import { z } from "zod"

import { ORDER_CHANNELS } from "@/features/order"
import { PAYMENT_METHODS } from "@/features/payment"

// ต้องตรงกับ sales-report.ts, payment-report.ts, product-report.ts และ report.range.ts ของ API
const day = z.iso.date()
const money = z.string()
const range = z.object({ startDate: day, endDate: day })

const change = <T extends z.ZodType>(difference: T) =>
  z.object({
    difference,
    /** null = ช่วงก่อนเป็น 0 หรือติดลบ */
    percent: z.number().nullable(),
  })

const previousRange = range.extend({
  /** ช่วงที่เลือกรวมวันนี้ ช่วงก่อนจึงนับถึงเวลานี้เท่านั้น */
  until: z.iso.datetime().nullable(),
})

const salesFigures = z.object({
  itemsTotal: money,
  discount: money,
  discountedOrders: z.number(),
  sales: money,
  deliveryFee: money,
  orders: z.number(),
  /** null = ไม่มีออเดอร์ที่สำเร็จ */
  averageOrder: money.nullable(),
  newOrders: z.number(),
  cancelledOrders: z.number(),
})

const sales = z.object({
  range,
  previousRange,
  current: salesFigures,
  previous: salesFigures,
  changes: z.object({
    sales: change(money),
    orders: change(z.number()),
    averageOrder: change(money).nullable(),
    discount: change(money),
  }),
  series: z.object({
    unit: z.enum(["day", "month"]),
    points: z.array(range.extend({ orders: z.number(), sales: money })),
  }),
  channels: z.array(
    z.object({ channel: z.enum(ORDER_CHANNELS), orders: z.number(), sales: money }),
  ),
})

/** `net` ติดลบได้ */
const paymentAmounts = z.object({ received: money, refunded: money, net: money })

const payments = z.object({
  range,
  previousRange,
  current: paymentAmounts,
  previous: paymentAmounts,
  changes: z.object({ received: change(money), refunded: change(money), net: change(money) }),
  methods: z.array(paymentAmounts.extend({ method: z.enum(PAYMENT_METHODS) })),
  pending: z.object({ count: z.number(), amount: money }),
  days: z.array(paymentAmounts.extend({ day })),
})

const products = z.object({
  range,
  itemsTotal: money,
  rows: z.array(
    z.object({
      /** CUSTOM = เค้กสั่งทำ ซึ่งรวมเป็นแถวเดียวและไม่มีชื่อ */
      type: z.enum(["PRODUCT", "SET", "CUSTOM"]),
      productId: z.string().nullable(),
      setId: z.string().nullable(),
      name: z.string().nullable(),
      isDeleted: z.boolean(),
      quantity: z.number(),
      amount: money,
      /** เปอร์เซ็นต์ของ `itemsTotal` null = ยอดรวมเป็น 0 */
      share: z.number().nullable(),
    }),
  ),
})

export const reportResponse = {
  sales: z.object({ data: sales }),
  payments: z.object({ data: payments }),
  products: z.object({ data: products }),
}

export type SalesResponse = z.infer<typeof sales>
export type PaymentsResponse = z.infer<typeof payments>
export type ProductsResponse = z.infer<typeof products>
