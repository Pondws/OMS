import { z } from "zod"

import { PaymentKind, PaymentMethod } from "../../../generated/prisma/client"
import { checkDateRange, listQuerySchema } from "../../shared/schemas/list-query"
import { positiveMoneySchema } from "../../shared/schemas/money"
import { sortQuery } from "../../shared/schemas/sort-query"
import { requiredTextSchema, textSchema } from "../../shared/schemas/text"
import { thaiDaySchema } from "../../shared/schemas/thai-day"
import { orderFilePathSchema } from "../order-files/order-files.schema"
import { paymentSort } from "./payment.sort"

const MAX_REASON = 200

export const reasonSchema = requiredTextSchema("กรุณากรอกเหตุผล").max(MAX_REASON)

const cashFields = z.strictObject({
  method: z.literal(PaymentMethod.CASH),
  amount: positiveMoneySchema,
  /** บังคับเฉพาะเมื่อรับน้อยกว่ามัดจำขั้นต่ำ */
  reason: textSchema().max(MAX_REASON).optional(),
})
const transferFields = cashFields.extend({
  method: z.literal(PaymentMethod.TRANSFER),
  slipPath: orderFilePathSchema("slips"),
})
const requestFields = { requestId: z.uuid(), orderId: z.uuid().toLowerCase() }

/** เงินที่บันทึกพร้อมกับการสร้างออเดอร์ */
export const receiptSchema = z.discriminatedUnion("method", [cashFields, transferFields])

export const paymentSchema = {
  get: listQuerySchema
    .pick({ page: true, limit: true })
    .extend({
      view: z.enum(["all", "pending"]).default("all"),
      kind: z.enum(PaymentKind).optional(),
      method: z.enum(PaymentMethod).optional(),
      /** วันที่บันทึกรายการ */
      startDate: thaiDaySchema.optional(),
      endDate: thaiDaySchema.optional(),
    })
    .superRefine(checkDateRange)
    .and(sortQuery(paymentSort)),
  receive: z.discriminatedUnion("method", [
    cashFields.extend(requestFields),
    transferFields.extend(requestFields),
  ]),
  refund: z.strictObject({
    ...requestFields,
    method: z.enum(PaymentMethod),
    amount: positiveMoneySchema,
    reason: reasonSchema,
  }),
  confirm: z.strictObject({ amount: positiveMoneySchema }),
  reason: z.strictObject({ reason: reasonSchema }),
}

export type GetPayments = z.infer<typeof paymentSchema.get>
export type Receipt = z.infer<typeof receiptSchema>
export type ReceivePayment = z.infer<typeof paymentSchema.receive>
export type RefundPayment = z.infer<typeof paymentSchema.refund>
export type ConfirmPayment = z.infer<typeof paymentSchema.confirm>
export type PaymentReason = z.infer<typeof paymentSchema.reason>
