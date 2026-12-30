import type { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { findUsers } from "../../lib/find-users"
import { prisma } from "../../lib/prisma"
import { lockCustomerRow } from "../customer/lock-customer"
import { lockOrder, ORDER_NOT_FOUND } from "./lock-order"
import { toActivity } from "./order.response"
import type { CreateOrderNote } from "./order.schema"
import { orderActivitySelect } from "./order.select"

const MAX_ATTEMPTS = 3

const findCustomerId = async (tx: Prisma.TransactionClient, orderId: string) => {
  const order = await tx.order.findUnique({ where: { id: orderId }, select: { customerId: true } })
  if (!order) throw new AppError(404, ORDER_NOT_FOUND)
  return order.customerId
}

/** ได้ null เมื่อออเดอร์ถูกย้ายไปลูกค้าอื่นระหว่างรอล็อก */
const saveNote = (userId: string, orderId: string, note: string) =>
  prisma.$transaction(async (tx) => {
    const customerId = await findCustomerId(tx, orderId)
    // ล็อกแถวเดียวกับการลบลูกค้า บันทึกที่ส่งสวนกันจึงถูกล้างไปด้วย หรือไม่ก็มาเห็นว่าลบแล้ว
    const customer = customerId ? await lockCustomerRow(tx, customerId) : undefined
    await lockOrder(tx, orderId)
    // ล็อกลูกค้าใหม่ตอนนี้ไม่ได้ เพราะต้องล็อกลูกค้าก่อนออเดอร์เสมอ จึงต้องเริ่ม transaction ใหม่
    if ((await findCustomerId(tx, orderId)) !== customerId) return null

    // ลบลูกค้าซ้ำไม่ได้ ข้อมูลส่วนตัวในบันทึกที่เพิ่มหลังจากนี้จึงไม่มีทางถูกล้างอีก
    if (customer?.isErased) {
      throw new AppError(409, "ข้อมูลลูกค้าของออเดอร์นี้ถูกลบแล้ว จึงเพิ่มบันทึกไม่ได้")
    }
    return tx.orderActivity.create({
      data: { orderId, type: "NOTE", note, createdById: userId },
      select: orderActivitySelect,
    })
  })

export const addOrderNote = async (userId: string, orderId: string, { note }: CreateOrderNote) => {
  // หาก่อนบันทึก ไม่งั้นถ้าหาไม่ได้จะตอบว่าไม่สำเร็จทั้งที่บันทึกไปแล้ว
  const users = await findUsers([userId])

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const activity = await saveNote(userId, orderId, note)
    if (activity) return toActivity(activity, users)
  }
  throw new AppError(409, "มีคนแก้ไขออเดอร์นี้พร้อมกัน จึงยังไม่ได้เพิ่มบันทึก กรุณาลองใหม่")
}
