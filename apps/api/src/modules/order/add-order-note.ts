import { AppError } from "../../errors/app-error"
import { findUsers } from "../../lib/find-users"
import { prisma } from "../../lib/prisma"
import { ORDER_NOT_FOUND } from "./lock-order"
import { toActivity } from "./order.response"
import type { CreateOrderNote } from "./order.schema"
import { orderActivitySelect } from "./order.select"

export const addOrderNote = async (userId: string, orderId: string, { note }: CreateOrderNote) => {
  // หาก่อนบันทึก ไม่งั้นถ้าหาไม่ได้จะตอบว่าไม่สำเร็จทั้งที่บันทึกไปแล้ว
  const users = await findUsers([userId])

  const activity = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: { customerId: true },
    })
    if (!order) throw new AppError(404, ORDER_NOT_FOUND)

    if (order.customerId) {
      // ล็อกแถวเดียวกับการลบลูกค้า บันทึกที่ส่งสวนกันจึงถูกล้างไปด้วย หรือไม่ก็มาเห็นว่าลบแล้ว
      const [customer] = await tx.$queryRaw<{ isErased: boolean }[]>`
        SELECT deleted_at IS NOT NULL AS "isErased" FROM customer
        WHERE id = ${order.customerId}::uuid FOR UPDATE
      `
      // ลบลูกค้าซ้ำไม่ได้ ข้อมูลส่วนตัวในบันทึกที่เพิ่มหลังจากนี้จึงไม่มีทางถูกล้างอีก
      if (customer.isErased) {
        throw new AppError(409, "ข้อมูลลูกค้าของออเดอร์นี้ถูกลบแล้ว จึงเพิ่มบันทึกไม่ได้")
      }
    }

    return tx.orderActivity.create({
      data: { orderId, type: "NOTE", note, createdById: userId },
      select: orderActivitySelect,
    })
  })

  return toActivity(activity, users)
}
