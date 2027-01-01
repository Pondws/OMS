import type { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { nextUpdatedAt } from "../../utils/next-updated-at"
import type { Actor } from "../payment/order-ledger"
import { pendingAmountOf } from "../payment/payment.rules"
import { withLateRefund } from "./late-refunds"
import { lockOrder } from "./lock-order"
import { getStockLines, moveStock, stockItemSelect } from "./order-stock"
import type { ChangeOrderStatus } from "./order.schema"
import { findStep, findTransition, ORDER_STATUS_TEXT, type StatusStep } from "./order.status"

type Tx = Prisma.TransactionClient

const resultSelect = { id: true, status: true, updatedAt: true } satisfies Prisma.OrderSelect

const orderSelect = {
  ...resultSelect,
  number: true,
  total: true,
  receivedAmount: true,
  refundedAmount: true,
  items: { select: { ...stockItemSelect, type: true } },
  payments: { select: { kind: true, status: true, amount: true } },
} satisfies Prisma.OrderSelect

/**
 * คำขอเดิมที่สำเร็จไปแล้วแต่คำตอบหาย: การเปลี่ยนแปลงครั้งแรกหลังเวอร์ชันที่หน้าเว็บเห็น
 * ต้องเป็นการเปลี่ยนสถานะของคนเดียวกันและมีเนื้อหาเดียวกันทุกอย่าง นอกนั้นคือคนอื่นเปลี่ยนไปก่อน
 */
const isAlreadyApplied = async (
  tx: Tx,
  actor: Actor,
  orderId: string,
  { from, to, updatedAt, reason, stock }: ChangeOrderStatus,
) => {
  const first = await tx.orderActivity.findFirst({
    where: { orderId, type: { in: ["STATUS_CHANGED", "EDITED"] }, createdAt: { gt: updatedAt } },
    orderBy: { createdAt: "asc" },
    select: { type: true, createdById: true, fromStatus: true, toStatus: true, note: true },
  })
  const isSame =
    first?.type === "STATUS_CHANGED" &&
    first.createdById === actor.id &&
    first.fromStatus === from &&
    first.toStatus === to &&
    first.note === (reason ?? null)
  if (!isSame || to !== "CANCELLED") return isSame

  // หลังเวอร์ชันที่เห็น รายการคืนเกิดได้จากการยกเลิกครั้งนี้เท่านั้น เพราะยกเลิกแล้วเปลี่ยนต่อไม่ได้
  const moved = await tx.stockMovement.findMany({
    where: { orderId, reason: { in: ["RETURN", "DAMAGED"] }, createdAt: { gt: updatedAt } },
    select: { reason: true },
  })
  // SKU ถูกลบหมดก่อนยกเลิก สิ่งที่เลือกจึงไม่มีผล
  if (!moved.length) return true
  return moved.some(({ reason }) => reason === "DAMAGED") === (stock === "DAMAGED")
}

const assertAllowed = (step: StatusStep, { reason, stock }: ChangeOrderStatus) => {
  if (!step.isAllowed) {
    const isRoleLow = step.blockers.some(({ code }) => code === "ROLE")
    const message = step.blockers.map((blocker) => blocker.message).join(" ")
    throw new AppError(isRoleLow ? 403 : 409, message)
  }
  if (step.needs.includes("REASON") && !reason) {
    throw new AppError(400, "กรุณากรอกเหตุผล", "reason")
  }
  if (step.needs.includes("STOCK_CHOICE") && !stock) {
    throw new AppError(400, "เลือกว่าจะคืนสต็อกหรือเป็นของเสีย", "stock")
  }
}

export const changeOrderStatus = (actor: Actor, id: string, body: ChangeOrderStatus) =>
  prisma.$transaction(
    async (tx) => {
      await lockOrder(tx, id)
      const order = await withLateRefund(
        tx,
        await tx.order.findUniqueOrThrow({ where: { id }, select: orderSelect }),
      )

      const isStatusChanged = order.status !== body.from
      if (isStatusChanged || order.updatedAt.getTime() !== body.updatedAt.getTime()) {
        if (await isAlreadyApplied(tx, actor, id, body)) {
          return { id, status: order.status, updatedAt: order.updatedAt }
        }
        const what = isStatusChanged
          ? `ออเดอร์นี้ถูกเปลี่ยนเป็น "${ORDER_STATUS_TEXT[order.status]}" ไปแล้ว`
          : "มีคนแก้ไขออเดอร์นี้ไปแล้ว"
        throw new AppError(409, `${what} กรุณาตรวจข้อมูลล่าสุดก่อนทำต่อ`)
      }

      const transition = findTransition(order.status, body.to)
      const stockLines = transition?.stock ? await getStockLines(tx, order, { lock: true }) : []
      const step = findStep(
        {
          ...order,
          role: actor.role,
          pendingAmount: pendingAmountOf(order.payments),
          hasCustomCake: order.items.some(({ type }) => type === "CUSTOM"),
          stockLines,
        },
        body.to,
      )
      if (!transition || !step) {
        const [from, to] = [ORDER_STATUS_TEXT[order.status], ORDER_STATUS_TEXT[body.to]]
        throw new AppError(409, `เปลี่ยนจาก "${from}" เป็น "${to}" ไม่ได้`)
      }
      assertAllowed(step, body)

      const updatedAt = nextUpdatedAt(order.updatedAt)
      const saved = await tx.order.update({
        where: { id },
        data: { status: body.to, updatedAt },
        select: resultSelect,
      })
      await tx.orderActivity.create({
        data: {
          orderId: id,
          type: "STATUS_CHANGED",
          fromStatus: order.status,
          toStatus: body.to,
          note: body.reason ?? null,
          createdById: actor.id,
          // ต้องมากกว่าเวอร์ชันเดิมเสมอ การตรวจคำขอซ้ำใช้เวลานี้
          createdAt: updatedAt,
        },
        select: { id: true },
      })
      if (transition.stock === "CUT") {
        await moveStock(tx, actor, order, stockLines, "CUT", updatedAt)
      } else if (transition.stock) {
        await moveStock(tx, actor, order, stockLines, body.stock ?? "RETURN", updatedAt)
      }
      return saved
    },
    // ออเดอร์มีได้ 50 SKU และเขียนทีละแถว ค่าปริยาย 5 วินาทีอาจไม่พอเมื่อฐานข้อมูลอยู่ไกล
    { timeout: 15_000 },
  )
