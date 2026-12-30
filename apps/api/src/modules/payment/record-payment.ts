import { PaymentKind, Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { hasPermission } from "../../permissions"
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
import { COUNTED_STATUS, receiptLimits } from "./payment.rules"
import type { Receipt, ReceivePayment, RefundPayment } from "./payment.schema"

type Tx = Prisma.TransactionClient
type SavedPayment = Prisma.PaymentGetPayload<{ select: typeof paymentSelect }>

/**
 * คำขอของคนละออเดอร์ไม่ได้รอล็อกเดียวกัน จึงต้องล็อกด้วยชื่อสลิปก่อนตรวจว่าเคยใช้หรือไม่
 * ต้องเป็นล็อกสุดท้ายของ transaction หลังจากนี้แตะได้เฉพาะแถวที่ถืออยู่แล้วหรือสร้างใหม่ จึงรอกันเป็นวงไม่ได้
 */
const claimSlip = async (tx: Tx, slipPath: string, field: string) => {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${slipPath}, 0))`
  if (await tx.payment.count({ where: { slipPath } })) {
    throw new AppError(409, "สลิปนี้ถูกใช้กับรายการอื่นแล้ว กรุณาอัปโหลดใหม่", field)
  }
}

const assertReceivable = (
  actor: Actor,
  order: OrderLedger,
  receipt: Receipt,
  pendingAmount: Prisma.Decimal,
  fieldPrefix: string,
) => {
  if (order.status === "CANCELLED") {
    throw new AppError(409, "ออเดอร์นี้ถูกยกเลิกแล้ว จึงรับเงินไม่ได้")
  }
  const { receivable, depositShortfall } = receiptLimits(order, pendingAmount)
  const amount = new Prisma.Decimal(receipt.amount)
  if (amount.gt(receivable)) {
    const message = receivable.isZero()
      ? "ไม่มียอดค้างให้รับแล้ว กรุณาตรวจรายการเงินของออเดอร์"
      : `รับได้ไม่เกิน ${formatBaht(receivable)} กรุณาตรวจรายการเงินของออเดอร์`
    throw new AppError(409, message, `${fieldPrefix}amount`)
  }
  if (amount.gte(depositShortfall)) return

  const minimum = `ยอดต่ำกว่ามัดจำขั้นต่ำ ${formatBaht(depositShortfall)}`
  if (!hasPermission(actor.role, "payment", "manage")) {
    throw new AppError(403, `${minimum} ต้องให้ผู้จัดการบันทึก`, `${fieldPrefix}amount`)
  }
  if (!receipt.reason) {
    throw new AppError(400, `${minimum} กรุณากรอกเหตุผล`, `${fieldPrefix}reason`)
  }
}

/** ผู้เรียกต้องล็อกออเดอร์แล้ว หรือเพิ่งสร้างใน transaction เดียวกัน */
export const saveReceipt = async (
  tx: Tx,
  actor: Actor,
  order: OrderLedger,
  requestId: string,
  receipt: Receipt,
  fieldPrefix = "",
) => {
  const pending = await tx.payment.aggregate({
    where: { orderId: order.id, kind: "RECEIPT", status: "PENDING" },
    _sum: { amount: true },
  })
  const pendingAmount = pending._sum.amount ?? new Prisma.Decimal(0)
  assertReceivable(actor, order, receipt, pendingAmount, fieldPrefix)

  const slipPath = receipt.method === "TRANSFER" ? receipt.slipPath : null
  if (slipPath) await claimSlip(tx, slipPath, `${fieldPrefix}slipPath`)

  const payment = await tx.payment.create({
    data: {
      requestId,
      orderId: order.id,
      kind: "RECEIPT",
      method: receipt.method,
      status: receipt.method === "CASH" ? COUNTED_STATUS : "PENDING",
      amount: receipt.amount,
      slipPath,
      reason: receipt.reason || null,
      createdById: actor.id,
    },
    select: paymentSelect,
  })
  if (payment.status === COUNTED_STATUS) await addToLedger(tx, order, { received: payment.amount })
  await addPaymentActivity(tx, actor, payment, "PAYMENT_RECEIVED", receipt.reason)
  return payment
}

const findSaved = async (
  client: Tx,
  { requestId, orderId }: { requestId: string; orderId: string },
  kind: PaymentKind,
) => {
  const payment = await client.payment.findUnique({ where: { requestId }, select: paymentSelect })
  if (payment && (payment.orderId !== orderId || payment.kind !== kind)) {
    throw new AppError(409, "รหัสคำขอนี้ถูกใช้กับรายการอื่นแล้ว กรุณาโหลดหน้าใหม่")
  }
  return payment
}

const recordOnce = async (
  body: { requestId: string; orderId: string },
  kind: PaymentKind,
  save: (tx: Tx, order: OrderLedger) => Promise<SavedPayment>,
) => {
  const existing = await findSaved(prisma, body, kind)
  if (existing) return { payment: existing, isNew: false }

  return prisma.$transaction(async (tx) => {
    const order = await lockLedger(tx, body.orderId)
    // คำขอเดียวกันที่มาพร้อมกันอาจบันทึกเสร็จระหว่างรอล็อก ต้องหาก่อนตรวจยอด เพราะยอดค้างอาจหมดไปกับรายการนั้น
    const saved = await findSaved(tx, body, kind)
    if (saved) return { payment: saved, isNew: false }
    return { payment: await save(tx, order), isNew: true }
  })
}

export const receivePayment = (actor: Actor, body: ReceivePayment) =>
  recordOnce(body, "RECEIPT", (tx, order) => saveReceipt(tx, actor, order, body.requestId, body))

export const refundPayment = (actor: Actor, body: RefundPayment) =>
  recordOnce(body, "REFUND", async (tx, order) => {
    const { netReceived } = moneySummary(order)
    const amount = new Prisma.Decimal(body.amount)
    if (amount.gt(netReceived)) {
      const message = netReceived.isZero()
        ? "ไม่มีเงินที่รับไว้ให้คืน"
        : `คืนได้ไม่เกินยอดที่รับไว้ ${formatBaht(netReceived)}`
      throw new AppError(409, message, "amount")
    }

    const { requestId, orderId, method, reason } = body
    const payment = await tx.payment.create({
      data: {
        requestId,
        orderId,
        kind: "REFUND",
        method,
        status: COUNTED_STATUS,
        amount,
        reason,
        createdById: actor.id,
      },
      select: paymentSelect,
    })
    await addToLedger(tx, order, { refunded: amount })
    await addPaymentActivity(tx, actor, payment, "PAYMENT_REFUNDED", reason)
    return payment
  })
