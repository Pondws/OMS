import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { findUsers } from "../../lib/find-users"
import { prisma } from "../../lib/prisma"
import { lockCustomerRow } from "../customer/lock-customer"
import { lockOrder } from "./lock-order"
import { toActivity } from "./order.response"
import type { CreateOrderNote } from "./order.schema"
import { orderActivitySelect } from "./order.select"

const findSaved = async (
  client: Prisma.TransactionClient,
  userId: string,
  orderId: string,
  { requestId, note }: CreateOrderNote,
) => {
  const saved = await client.orderActivity.findUnique({
    where: { requestId },
    select: { ...orderActivitySelect, orderId: true },
  })
  if (!saved) return null

  const { orderId: savedOrderId, ...activity } = saved
  // ข้อความที่บันทึกแล้วอาจถูกล้างเพราะเปลี่ยนหรือลบลูกค้า จึงเทียบข้อความไม่ได้ แต่ยังเป็นคำขอเดิม
  const isSameNote = activity.note === null || activity.note === note
  if (savedOrderId !== orderId.toLowerCase() || activity.createdById !== userId || !isSameNote) {
    throw new AppError(409, "รหัสคำขอนี้ถูกใช้กับรายการอื่นแล้ว กรุณาโหลดหน้าใหม่")
  }
  return activity
}

export const addOrderNote = async (userId: string, orderId: string, body: CreateOrderNote) => {
  const { requestId, note, customerId } = body
  // หาก่อนบันทึก ไม่งั้นถ้าหาไม่ได้จะตอบว่าไม่สำเร็จทั้งที่บันทึกไปแล้ว
  const users = await findUsers([userId])

  // ต้องหาบันทึกเดิมก่อนตรวจอย่างอื่น เพราะตอนส่งซ้ำ ลูกค้าอาจถูกเปลี่ยนหรือลบไปแล้ว
  const existing = await findSaved(prisma, userId, orderId, body)
  if (existing) return { activity: toActivity(existing, users), isNew: false }

  const { activity, isNew } = await prisma.$transaction(async (tx) => {
    // ล็อกแถวเดียวกับการลบลูกค้า บันทึกที่ส่งสวนกันจึงถูกล้างไปด้วย หรือไม่ก็มาเห็นว่าลบแล้ว
    const customer = customerId ? await lockCustomerRow(tx, customerId) : undefined
    await lockOrder(tx, orderId)
    // คำขอเดียวกันที่มาพร้อมกันอาจบันทึกเสร็จระหว่างรอล็อก
    const saved = await findSaved(tx, userId, orderId, body)
    if (saved) return { activity: saved, isNew: false }

    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { customerId: true },
    })
    // ข้อความอาจพูดถึงลูกค้าเดิม ถ้าบันทึกให้ลูกค้าใหม่ การลบลูกค้าเดิมจะล้างไม่ถึง
    if (order.customerId !== customerId) {
      throw new AppError(409, "ลูกค้าของออเดอร์นี้เพิ่งถูกเปลี่ยน จึงยังไม่ได้เพิ่มบันทึก กรุณาตรวจข้อความแล้วลองใหม่")
    }

    // ลบลูกค้าซ้ำไม่ได้ ข้อมูลส่วนตัวในบันทึกที่เพิ่มหลังจากนี้จึงไม่มีทางถูกล้างอีก
    if (customer?.isErased) {
      throw new AppError(409, "ข้อมูลลูกค้าของออเดอร์นี้ถูกลบแล้ว จึงเพิ่มบันทึกไม่ได้")
    }
    const created = await tx.orderActivity.create({
      data: { requestId, orderId, type: "NOTE", note, createdById: userId },
      select: orderActivitySelect,
    })
    return { activity: created, isNew: true }
  })
  return { activity: toActivity(activity, users), isNew }
}
