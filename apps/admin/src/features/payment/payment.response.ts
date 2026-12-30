import { z } from "zod"

// ค่าทั้งหมดต้องตรงกับ enum ใน schema.prisma และ payment.rules.ts ของ API
export const PAYMENT_KINDS = ["RECEIPT", "REFUND"] as const
export const PAYMENT_METHODS = ["CASH", "TRANSFER"] as const
export const PAYMENT_STATUSES = ["PENDING", "CONFIRMED", "REJECTED", "VOIDED"] as const
export const PAYMENT_ACTIONS = ["CONFIRM", "REJECT", "VOID"] as const
export const MONEY_ACTIONS = ["RECEIVE", "RECEIVE_BELOW_DEPOSIT", "REFUND"] as const

/** ใช้เป็นค่าของ `view` ต้องตรงกับ payment.schema.ts ของ API */
export const PAYMENT_VIEWS = ["all", "pending"] as const

const kind = z.enum(PAYMENT_KINDS)
const method = z.enum(PAYMENT_METHODS)
const status = z.enum(PAYMENT_STATUSES)
/** จำนวนเงินเป็นข้อความทศนิยม 2 ตำแหน่งทุกช่อง */
const money = z.string()
const user = z.object({ id: z.string(), name: z.string() }).nullable()

/** null = ไม่มีสลิป ส่วนลิงก์ข้างในมีอายุ 10 นาที และเป็น null เมื่อ API สร้างลิงก์ไม่ได้ */
const slip = z.object({ url: z.string().nullable(), smallUrl: z.string().nullable() }).nullable()
/** สิ่งที่ผู้ใช้คนนี้ทำกับรายการนี้ได้ */
const actions = z.array(z.enum(PAYMENT_ACTIONS))

const summary = z.object({ id: z.string(), kind, method, amount: money })

const payment = summary.extend({
  status,
  /** เหตุผลล่าสุด ของเดิมก่อนยกเลิกรายการอยู่ในประวัติออเดอร์ */
  reason: z.string().nullable(),
  createdAt: z.iso.datetime(),
  createdBy: user,
  checkedAt: z.iso.datetime().nullable(),
  checkedBy: user,
  slip,
  actions,
})

const listItem = summary.extend({
  status,
  createdAt: z.iso.datetime(),
  /** ผู้ใช้คนนี้ตรวจสลิปของรายการนี้ได้ */
  canCheck: z.boolean(),
  order: z.object({
    id: z.string(),
    number: z.number(),
    /** null = ลูกค้าหน้าร้านที่ไม่ได้บอกชื่อ หรือลูกค้าที่ถูกลบข้อมูลแล้ว */
    customerName: z.string().nullable(),
  }),
})

/** ข้อมูลล่าสุดที่ใช้ตรวจสลิปจากรายการเงิน */
const slipCheck = z.object({
  id: z.string(),
  status,
  amount: money,
  slip,
  actions,
  order: z.object({ id: z.string(), number: z.number(), outstanding: money }),
})

/** ส่วนของยอดเงินออเดอร์ที่ใช้รับและคืนเงิน */
const orderMoney = z.object({
  netReceived: money,
  outstanding: money,
  amountToReturn: money,
  pendingAmount: money,
  /** รับเพิ่มได้ไม่เกินนี้ หักรายการที่รอตรวจแล้ว */
  receivable: money,
  /** รับน้อยกว่านี้ต้องมีสิทธิ์ RECEIVE_BELOW_DEPOSIT และเหตุผล */
  depositShortfall: money,
  actions: z.array(z.enum(MONEY_ACTIONS)),
})

export const paymentResponse = {
  /** ใช้ในประวัติออเดอร์ ยอดเป็นค่าล่าสุด ไม่ใช่ตอนที่เกิดเหตุการณ์ */
  summary,
  payment,
  orderMoney,
  list: z.object({
    data: z.array(listItem),
    meta: z.object({ total: z.number(), totalPages: z.number() }),
    /** ของทุกหน้าที่ตรงกับตัวกรอง นับเฉพาะรายการที่ยืนยันแล้ว */
    totals: z.object({ received: money, refunded: money }),
  }),
  counts: z.object({ data: z.object({ pending: z.number() }) }),
  slipCheck: z.object({ data: slipCheck }),
  saved: z.object({ data: summary.extend({ orderId: z.string(), status }) }),
  files: z.object({ data: z.tuple([z.object({ path: z.string() })]) }),
}

export type PaymentSummaryResponse = z.infer<typeof summary>
export type PaymentResponse = z.infer<typeof payment>
export type PaymentListItemResponse = z.infer<typeof listItem>
export type SlipCheckResponse = z.infer<typeof slipCheck>
export type OrderMoneyResponse = z.infer<typeof orderMoney>
