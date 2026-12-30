import { z } from "zod"

const listItem = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  /** ทั้งสามช่องไม่นับออเดอร์ที่ยกเลิก */
  orderCount: z.number(),
  totalSpent: z.string(),
  lastOrderedAt: z.iso.datetime().nullable(),
})

const address = z.object({
  id: z.string(),
  label: z.string().nullable(),
  recipientName: z.string(),
  recipientPhone: z.string(),
  address: z.string(),
  postalCode: z.string().nullable(),
  isDefault: z.boolean(),
})

const detail = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  allergies: z.string().nullable(),
  note: z.string().nullable(),
  createdAt: z.iso.datetime(),
  /** ส่งกลับไปตอนบันทึก เพื่อตรวจว่ามีคนแก้ไปก่อนหรือไม่ */
  updatedAt: z.iso.datetime(),
  /** ที่อยู่หลักมาก่อน */
  addresses: z.array(address),
})

const openMoneyOrder = z.object({
  id: z.string(),
  number: z.number(),
  outstanding: z.string(),
  amountToReturn: z.string(),
  pendingAmount: z.string(),
})

export const customerResponse = {
  list: z.object({
    data: z.array(listItem),
    meta: z.object({ total: z.number(), totalPages: z.number() }),
  }),
  detail: z.object({ data: detail }),
  address: z.object({ data: address }),
  /** ใช้ทั้งก่อนลบ และเมื่อ API ไม่ยอมลบเพราะรายการเปลี่ยน */
  openMoney: z.object({ data: z.array(openMoneyOrder) }),
  phoneOwner: z.object({ data: z.object({ id: z.string(), name: z.string() }) }),
}

export type ListItemResponse = z.infer<typeof listItem>
export type AddressResponse = z.infer<typeof address>
export type DetailResponse = z.infer<typeof detail>
export type OpenMoneyOrderResponse = z.infer<typeof openMoneyOrder>
