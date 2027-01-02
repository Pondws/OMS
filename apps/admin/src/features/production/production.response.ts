import { z } from "zod"

import { ORDER_FULFILLMENTS, ORDER_STATUSES } from "@/features/order"

// ค่าทั้งหมดต้องตรงกับ production.schema.ts และ production.service.ts ของ API
export const PRODUCTION_VIEWS = ["today", "week", "all"] as const
export const TICKET_STATUSES = ["CONFIRMED", "IN_PRODUCTION"] as const
export const PRODUCTION_STEPS = ["IN_PRODUCTION", "READY"] as const

const dateTime = z.iso.datetime()

const item = z.object({
  type: z.enum(["SKU", "CUSTOM", "SET"]),
  name: z.string(),
  variantLabel: z.string().nullable(),
  quantity: z.number(),
  cakeMessage: z.string().nullable(),
  /** ของที่เลือกในเซ็ต ว่างเมื่อไม่ใช่เซ็ต */
  components: z.array(
    z.object({
      name: z.string(),
      variantLabel: z.string().nullable(),
      /** ต่อ 1 เซ็ต */
      quantity: z.number(),
    }),
  ),
})

const listItem = z.object({
  id: z.string(),
  number: z.number(),
  status: z.enum(TICKET_STATUSES),
  dueAt: dateTime,
  fulfillment: z.enum(ORDER_FULFILLMENTS),
  hasAllergy: z.boolean(),
  /** null = ไม่เคยถูกแก้ */
  editedAt: dateTime.nullable(),
  imageCount: z.number(),
  items: z.array(item),
})

const ticket = listItem.extend({
  status: z.enum([...TICKET_STATUSES, "READY"]),
  updatedAt: dateTime,
  /** ข้อมูลของลูกค้าตอนนี้ เปลี่ยนได้โดยที่ `updatedAt` เท่าเดิม */
  customerAllergies: z.string().nullable(),
  allergyNote: z.string().nullable(),
  instructions: z.string().nullable(),
  items: z.array(
    item.extend({
      details: z.string().nullable(),
      images: z.array(
        z.object({
          path: z.string(),
          /** ลิงก์อายุ 10 นาที เป็น null เมื่อ API สร้างลิงก์ไม่ได้ */
          url: z.string().nullable(),
          smallUrl: z.string().nullable(),
        }),
      ),
    }),
  ),
  /** กฎทั้งหมดอยู่ใน API หน้าเว็บแสดงตามที่ได้รับ */
  steps: z.array(
    z.object({
      to: z.enum(PRODUCTION_STEPS),
      isPrimary: z.boolean(),
      isAllowed: z.boolean(),
      blockers: z.array(z.string()),
      notices: z.array(z.string()),
    }),
  ),
})

export const productionResponse = {
  list: z.object({ data: z.array(listItem), meta: z.object({ total: z.number() }) }),
  ticket: z.object({ data: ticket }),
  /** ส่งซ้ำแล้วได้สถานะตอนนี้ ซึ่งคนอื่นอาจเปลี่ยนต่อไปแล้ว */
  changed: z.object({
    data: z.object({ id: z.string(), status: z.enum(ORDER_STATUSES), updatedAt: dateTime }),
  }),
}

export type ListItemResponse = z.infer<typeof listItem>
export type TicketResponse = z.infer<typeof ticket>
