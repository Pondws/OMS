import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { findUsers } from "../../lib/find-users"
import { prisma } from "../../lib/prisma"
import type { CreateOrderNote } from "./order.schema"
import { orderActivitySelect } from "./order.select"

const isErased = (customer: { deletedAt: Date | null } | null) => !!customer?.deletedAt

/** ไม่ใช้ `lockCustomer` เพราะออเดอร์ของลูกค้าที่ถูกลบไปแล้วยังเพิ่มบันทึกได้ */
const lockCustomerRow = async (tx: Prisma.TransactionClient, id: string) => {
  const [customer] = await tx.$queryRaw<{ deletedAt: Date | null }[]>`
    SELECT deleted_at AS "deletedAt" FROM customer WHERE id = ${id}::uuid FOR UPDATE
  `
  return customer
}

export const addOrderNote = async (userId: string, orderId: string, { note }: CreateOrderNote) => {
  const { createdById, ...activity } = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: { customerId: true, customer: { select: { deletedAt: true } } },
    })
    if (!order) throw new AppError(404, "ไม่พบออเดอร์นี้")

    if (order.customerId) {
      const customer = await lockCustomerRow(tx, order.customerId)
      // การลบล้างบันทึกไปแล้ว ถ้าบันทึกต่อ ข้อความที่พิมพ์ไว้ก่อนลบอาจเหลือข้อมูลส่วนตัว
      if (isErased(customer) && !isErased(order.customer)) {
        throw new AppError(409, "ข้อมูลลูกค้าเพิ่งถูกลบ กรุณาตรวจข้อความแล้วบันทึกอีกครั้ง")
      }
    }

    return tx.orderActivity.create({
      data: { orderId, type: "NOTE", note, createdById: userId },
      select: orderActivitySelect,
    })
  })

  const users = await findUsers([createdById])
  return { ...activity, createdBy: users.get(createdById) ?? null }
}
