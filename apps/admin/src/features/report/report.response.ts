import { z } from "zod"

import { ORDER_CHANNELS } from "@/features/order"

// ต้องตรงกับ sales-report.ts และ report.range.ts ของ API
const day = z.iso.date()
const money = z.string()
const range = z.object({ startDate: day, endDate: day })

const change = <T extends z.ZodType>(difference: T) =>
  z.object({
    difference,
    /** null = ช่วงก่อนเป็น 0 */
    percent: z.number().nullable(),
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
  previousRange: range.extend({
    /** ช่วงที่เลือกรวมวันนี้ ช่วงก่อนจึงนับถึงเวลานี้เท่านั้น */
    until: z.iso.datetime().nullable(),
  }),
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

export const reportResponse = { sales: z.object({ data: sales }) }

export type SalesResponse = z.infer<typeof sales>
