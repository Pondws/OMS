import { PaymentStatus, Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { formatBaht } from "../../utils/format-baht"
import { moneySummary } from "../order/order.money"
import {
  addPaymentActivity,
  addToLedger,
  lockLedger,
  paymentSelect,
  type Actor,
  type OrderLedger,
} from "./order-ledger"
import { canUndo, COUNTED_STATUS } from "./payment.rules"
import type { ConfirmPayment, PaymentReason } from "./payment.schema"

type Tx = Prisma.TransactionClient
type PaymentRow = Prisma.PaymentGetPayload<{ select: typeof paymentSelect }>

export const PAYMENT_NOT_FOUND = "ไม่พบรายการเงินนี้"

const DONE_MESSAGES: Partial<Record<PaymentStatus, string>> = {
  CONFIRMED: "รายการนี้ถูกยืนยันไปแล้ว",
  REJECTED: "สลิปนี้ถูกบันทึกว่าไม่ผ่านไปแล้ว",
  VOIDED: "รายการนี้ถูกยกเลิกไปแล้ว",
}

const changePayment = (
  id: string,
  allowed: PaymentStatus[],
  change: (tx: Tx, payment: PaymentRow, order: OrderLedger) => Promise<PaymentRow>,
) =>
  prisma.$transaction(async (tx) => {
    const found = await tx.payment.findUnique({ where: { id }, select: { orderId: true } })
    if (!found) throw new AppError(404, PAYMENT_NOT_FOUND)

    const order = await lockLedger(tx, found.orderId)
    // อ่านหลังล็อก เพราะคนอื่นอาจเพิ่งตรวจหรือยกเลิกรายการนี้ไป
    const payment = await tx.payment.findUniqueOrThrow({ where: { id }, select: paymentSelect })
    if (!allowed.includes(payment.status)) {
      throw new AppError(409, DONE_MESSAGES[payment.status] ?? "ทำรายการนี้ไม่ได้แล้ว")
    }
    return change(tx, payment, order)
  })

const checkedBy = (actor: Actor) => ({ checkedById: actor.id, checkedAt: new Date() })

export const confirmPayment = (actor: Actor, id: string, body: ConfirmPayment) =>
  changePayment(id, ["PENDING"], async (tx, payment, order) => {
    // เกินยอดค้างได้ เพราะเงินเข้ามาจริงแล้ว ออเดอร์จะแสดงยอดที่ต้องคืนแทน
    const amount = new Prisma.Decimal(body.amount)
    const saved = await tx.payment.update({
      where: { id },
      data: { status: COUNTED_STATUS, amount, ...checkedBy(actor) },
      select: paymentSelect,
    })
    await addToLedger(tx, order, { received: amount })
    const note = amount.equals(payment.amount)
      ? undefined
      : `ยอดที่บันทึกไว้ ${formatBaht(payment.amount)} ได้รับจริง ${formatBaht(amount)}`
    await addPaymentActivity(tx, actor, saved, "PAYMENT_CONFIRMED", note)
    return saved
  })

export const rejectPayment = (actor: Actor, id: string, { reason }: PaymentReason) =>
  changePayment(id, ["PENDING"], async (tx) => {
    const saved = await tx.payment.update({
      where: { id },
      data: { status: "REJECTED", reason, ...checkedBy(actor) },
      select: paymentSelect,
    })
    await addPaymentActivity(tx, actor, saved, "PAYMENT_REJECTED", reason)
    return saved
  })

export const voidPayment = (actor: Actor, id: string, { reason }: PaymentReason) =>
  changePayment(id, ["PENDING", "CONFIRMED"], async (tx, payment, order) => {
    if (!canUndo(payment, moneySummary(order).netReceived)) {
      throw new AppError(409, "ยกเลิกไม่ได้ เพราะคืนเงินจากยอดนี้ไปแล้ว ต้องยกเลิกรายการคืนเงินก่อน")
    }
    const saved = await tx.payment.update({
      where: { id },
      data: { status: "VOIDED", reason },
      select: paymentSelect,
    })
    // รายการที่รอตรวจยังไม่เคยถูกนับเข้ายอดของออเดอร์
    if (payment.status === COUNTED_STATUS) {
      const amount = payment.amount.negated()
      await addToLedger(
        tx,
        order,
        payment.kind === "REFUND" ? { refunded: amount } : { received: amount },
      )
    }
    await addPaymentActivity(tx, actor, saved, "PAYMENT_VOIDED", reason)
    return saved
  })
