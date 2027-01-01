import { z } from "zod"

import { ORDER_FULFILLMENTS, ORDER_STATUSES } from "@/features/order"

// ต้องตรงกับ get-schedule.ts ของ API
const stop = z.object({
  id: z.string(),
  number: z.number(),
  status: z.enum(ORDER_STATUSES),
  dueAt: z.iso.datetime(),
  fulfillment: z.enum(ORDER_FULFILLMENTS),
  /** null = ลูกค้าหน้าร้านที่ไม่ได้บอกชื่อ หรือลูกค้าที่ถูกลบข้อมูลแล้ว */
  customerName: z.string().nullable(),
  customerPhone: z.string().nullable(),
  recipientName: z.string().nullable(),
  recipientPhone: z.string().nullable(),
  address: z.string().nullable(),
  postalCode: z.string().nullable(),
  /** ยังไม่หักสลิปที่รอตรวจ */
  outstanding: z.string(),
  pendingAmount: z.string(),
  items: z.array(
    z.object({ name: z.string(), variantLabel: z.string().nullable(), quantity: z.number() }),
  ),
})

export const scheduleResponse = {
  schedule: z.object({
    data: z.object({
      orders: z.array(stop),
      /** ออเดอร์ของวันก่อนที่ยังไม่จบ มีเฉพาะเมื่อดูวันนี้ */
      overdue: z.array(stop),
    }),
    meta: z.object({ total: z.number(), overdueTotal: z.number() }),
  }),
}

export type StopResponse = z.infer<typeof stop>
export type ScheduleResponse = z.infer<typeof scheduleResponse.schedule>
