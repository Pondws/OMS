import { AppError } from "../../errors/app-error"
import { findUsers } from "../../lib/find-users"
import { prisma } from "../../lib/prisma"
import { lockCustomerRow } from "../customer/lock-customer"
import { lockOrder } from "./lock-order"
import { toActivity } from "./order.response"
import type { CreateOrderNote } from "./order.schema"
import { orderActivitySelect } from "./order.select"

export const addOrderNote = async (
  userId: string,
  orderId: string,
  { note, customerId }: CreateOrderNote,
) => {
  // หาก่อนบันทึก ไม่งั้นถ้าหาไม่ได้จะตอบว่าไม่สำเร็จทั้งที่บันทึกไปแล้ว
  const users = await findUsers([userId])

  const activity = await prisma.$transaction(async (tx) => {
    // ล็อกแถวเดียวกับการลบลูกค้า บันทึกที่ส่งสวนกันจึงถูกล้างไปด้วย หรือไม่ก็มาเห็นว่าลบแล้ว
    const customer = customerId ? await lockCustomerRow(tx, customerId) : undefined
    await lockOrder(tx, orderId)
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
    return tx.orderActivity.create({
      data: { orderId, type: "NOTE", note, createdById: userId },
      select: orderActivitySelect,
    })
  })
  return toActivity(activity, users)
}
