import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { nextUpdatedAt } from "../../utils/next-updated-at"
import { startOfThaiDay } from "../../utils/thai-day"
import type { Actor } from "../payment/order-ledger"
import { editIdOf } from "./edit-id"
import { lockOrder } from "./lock-order"
import { rescheduleAccess } from "./order.edit"
import type { RescheduleOrder } from "./order.schema"
import { rescheduleNote } from "./reschedule-note"

const resultSelect = { id: true, status: true, dueAt: true, updatedAt: true } as const

/** เปลี่ยนเฉพาะวันรับ จึงทำได้แม้ตัดสต็อกไปแล้ว */
export const rescheduleOrder = (actor: Actor, id: string, body: RescheduleOrder) =>
  prisma.$transaction(async (tx) => {
    await lockOrder(tx, id)
    const { customer, ...order } = await tx.order.findUniqueOrThrow({
      where: { id },
      select: { ...resultSelect, customer: { select: { deletedAt: true } } },
    })

    const editId = editIdOf(actor, id, body)
    if (order.updatedAt.getTime() !== body.updatedAt.getTime()) {
      const applied = await tx.orderActivity.findUnique({
        where: { id: editId },
        select: { id: true },
      })
      if (applied) return order
      throw new AppError(
        409,
        "มีคนแก้ไขหรือเปลี่ยนสถานะออเดอร์นี้ไปแล้ว จึงยังไม่ได้เลื่อนนัด กรุณาตรวจข้อมูลล่าสุดก่อนทำต่อ",
        "updatedAt",
      )
    }

    const access = rescheduleAccess({
      status: order.status,
      role: actor.role,
      isCustomerErased: !!customer?.deletedAt,
    })
    if (!access.isAllowed) throw new AppError(access.isRoleLow ? 403 : 409, access.blocker!)
    if (body.dueAt.getTime() === order.dueAt.getTime()) {
      throw new AppError(400, "วันและเวลาใหม่ตรงกับนัดเดิม", "dueAt")
    }
    if (body.dueAt < startOfThaiDay(new Date())) {
      throw new AppError(400, "วันรับต้องไม่ก่อนวันนี้", "dueAt")
    }

    const updatedAt = nextUpdatedAt(order.updatedAt)
    const saved = await tx.order.update({
      where: { id },
      data: { dueAt: body.dueAt, updatedAt },
      select: resultSelect,
    })
    await tx.orderActivity.create({
      data: {
        id: editId,
        orderId: id,
        type: "EDITED",
        note: rescheduleNote(order.dueAt, body.dueAt, body.reason),
        createdById: actor.id,
        // ต้องมากกว่าเวอร์ชันเดิมเสมอ การตรวจคำขอเปลี่ยนสถานะซ้ำใช้เวลานี้
        createdAt: updatedAt,
      },
      select: { id: true },
    })
    return saved
  })
