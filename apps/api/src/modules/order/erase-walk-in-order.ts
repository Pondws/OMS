import type { OrderActivityType, OrderStatus, Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { openMoneyOf } from "../customer/open-money"
import type { Actor } from "../payment/order-ledger"
import { ERASED, eraseOrderFields } from "./erase-order-fields"
import { withLateRefund } from "./late-refunds"
import { lockOrder } from "./lock-order"
import type { EraseOrder } from "./order.schema"
import { hasRescheduleReason } from "./reschedule-note"

const personalSelect = {
  customerName: true,
  customerPhone: true,
  recipientName: true,
  recipientPhone: true,
  address: true,
  postalCode: true,
  allergyNote: true,
  instructions: true,
} satisfies Prisma.OrderSelect

type PersonalField = keyof typeof personalSelect
const PERSONAL_FIELDS = Object.keys(personalSelect) as PersonalField[]

type ErasableOrder = Record<PersonalField, string | null> & {
  status: OrderStatus
  customerId: string | null
  activities: { type: OrderActivityType; note: string | null }[]
}

const isFinished = (status: OrderStatus) => status === "COMPLETED" || status === "CANCELLED"

/** ออเดอร์ที่จบแล้วของลูกค้าหน้าร้าน และยังมีข้อมูลส่วนตัวเหลือ */
export const hasErasableData = (order: ErasableOrder): boolean =>
  order.customerId === null &&
  isFinished(order.status) &&
  (PERSONAL_FIELDS.some((field) => order[field] !== null && order[field] !== ERASED) ||
    order.activities.some(
      (activity) =>
        (activity.type === "NOTE" && activity.note !== null) || hasRescheduleReason(activity),
    ))

export const eraseWalkInOrder = (
  actor: Actor,
  id: string,
  { isOpenMoneyShown }: EraseOrder,
): Promise<void> =>
  prisma.$transaction(async (tx) => {
    await lockOrder(tx, id)
    const order = await tx.order.findUniqueOrThrow({
      where: { id },
      select: {
        ...personalSelect,
        id: true,
        customerId: true,
        status: true,
        total: true,
        receivedAmount: true,
        refundedAmount: true,
        payments: { select: { kind: true, status: true, amount: true } },
        activities: { select: { type: true, note: true } },
      },
    })

    if (order.customerId !== null) {
      throw new AppError(409, "ออเดอร์นี้มีลูกค้าในระบบ ให้ลบข้อมูลจากหน้าลูกค้า")
    }
    if (!isFinished(order.status)) throw new AppError(409, "ล้างไม่ได้ เพราะออเดอร์ยังไม่จบ")
    // ตรวจก่อนเรื่องเงิน เพราะครั้งก่อนอาจล้างสำเร็จแล้วแต่หมดเวลา จะตอบว่ายังไม่ได้ล้างไม่ได้
    if (!hasErasableData(order)) return
    // หลังล้างจะไม่เหลือชื่อและเบอร์ไว้ตามเรื่องเงิน คนล้างจึงต้องเคยเห็นว่ายังมียอดค้าง
    if (!isOpenMoneyShown && openMoneyOf(await withLateRefund(tx, order))) {
      throw new AppError(409, "ยังไม่ได้ล้าง เพราะออเดอร์นี้ยังมีเงินค้าง กรุณาตรวจยอดล่าสุดแล้วยืนยันอีกครั้ง")
    }

    await eraseOrderFields(tx, { id })
    await tx.orderActivity.create({
      data: {
        orderId: id,
        type: "EDITED",
        note: "ล้างข้อมูลส่วนตัวของลูกค้าหน้าร้าน",
        createdById: actor.id,
      },
      select: { id: true },
    })
  })
