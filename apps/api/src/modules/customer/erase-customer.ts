import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { lockCustomer } from "./lock-customer"

const ERASED = "ลบแล้ว"

/** ล้างข้อมูลส่วนตัวแต่เก็บแถวไว้ เพราะยอดออเดอร์เก่ายังต้องใช้ */
export const eraseCustomer = (id: string) =>
  prisma.$transaction(async (tx) => {
    await lockCustomer(tx, id)

    const openOrders = await tx.order.count({
      where: { customerId: id, status: { notIn: ["COMPLETED", "CANCELLED"] } },
    })
    if (openOrders > 0) {
      throw new AppError(409, `ลบไม่ได้ เพราะมีออเดอร์ที่ยังไม่จบ ${openOrders} รายการ`)
    }

    const personalFields = {
      customerName: null,
      customerPhone: null,
      postalCode: null,
      allergyNote: null,
      instructions: null,
    }
    await tx.order.updateMany({
      where: { customerId: id, fulfillment: "PICKUP" },
      data: { ...personalFields, recipientName: null, recipientPhone: null, address: null },
    })
    // order_delivery_check บังคับให้สามช่องนี้มีค่าเมื่อเป็นการจัดส่ง
    await tx.order.updateMany({
      where: { customerId: id, fulfillment: "DELIVERY" },
      data: { ...personalFields, recipientName: ERASED, recipientPhone: ERASED, address: ERASED },
    })
    // เหตุผลของการเปลี่ยนสถานะและการเงินเก็บไว้เป็นหลักฐาน จึงล้างเฉพาะบันทึกภายใน
    await tx.orderActivity.updateMany({
      where: { type: "NOTE", order: { customerId: id } },
      data: { note: null },
    })

    await tx.customerAddress.deleteMany({ where: { customerId: id } })
    await tx.customer.update({
      where: { id },
      data: {
        name: ERASED,
        phone: null,
        email: null,
        allergies: null,
        note: null,
        deletedAt: new Date(),
      },
    })
  })
