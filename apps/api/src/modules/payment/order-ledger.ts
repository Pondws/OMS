import { OrderActivityType, Prisma, type UserRole } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { MAX_AMOUNT } from "../../shared/schemas/money"
import { withLateRefund } from "../order/late-refunds"
import { lockOrder } from "../order/lock-order"

type Tx = Prisma.TransactionClient

export type Actor = { id: string; role: UserRole }

export const paymentSelect = {
  id: true,
  orderId: true,
  kind: true,
  method: true,
  status: true,
  amount: true,
} satisfies Prisma.PaymentSelect

export const ledgerSelect = {
  id: true,
  status: true,
  total: true,
  receivedAmount: true,
  refundedAmount: true,
  updatedAt: true,
} satisfies Prisma.OrderSelect

export type OrderLedger = Prisma.OrderGetPayload<{ select: typeof ledgerSelect }> & {
  refundedAfterCompletion: Prisma.Decimal
}

export const lockLedger = async (tx: Tx, orderId: string): Promise<OrderLedger> => {
  await lockOrder(tx, orderId)
  return withLateRefund(
    tx,
    await tx.order.findUniqueOrThrow({ where: { id: orderId }, select: ledgerSelect }),
  )
}

/** ผู้เรียกต้องล็อกออเดอร์แล้ว */
export const addToLedger = async (
  tx: Tx,
  order: OrderLedger,
  change: { received?: Prisma.Decimal; refunded?: Prisma.Decimal },
) => {
  const receivedAmount = order.receivedAmount.plus(change.received ?? 0)
  const refundedAmount = order.refundedAmount.plus(change.refunded ?? 0)
  if (receivedAmount.gt(MAX_AMOUNT)) {
    throw new AppError(400, "ยอดรับของออเดอร์สูงเกินกว่าที่ระบบรองรับ", "amount")
  }
  await tx.order.update({
    where: { id: order.id },
    // เงินไม่ใช่เนื้อหาออเดอร์ คนที่กำลังแก้อยู่ต้องไม่ถูกบอกว่าข้อมูลเก่า
    data: { receivedAmount, refundedAmount, updatedAt: order.updatedAt },
  })
}

export const addPaymentActivity = (
  tx: Tx,
  actor: Actor,
  payment: { id: string; orderId: string },
  type: OrderActivityType,
  note?: string,
) =>
  tx.orderActivity.create({
    data: {
      orderId: payment.orderId,
      paymentId: payment.id,
      type,
      note: note || null,
      createdById: actor.id,
    },
    select: { id: true },
  })
