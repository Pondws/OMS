import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { lockCustomerOrders } from "../order/lock-order"
import type { DeleteCustomer } from "./customer.schema"
import { lockCustomer } from "./lock-customer"
import { findOpenMoneyOrders } from "./open-money"

const ERASED = "ลบแล้ว"

/** ล้างข้อมูลส่วนตัวแต่เก็บแถวไว้ เพราะยอดออเดอร์เก่ายังต้องใช้ */
export const eraseCustomer = (id: string, { shownOrderIds }: DeleteCustomer) =>
  prisma.$transaction(async (tx) => {
    await lockCustomer(tx, id)
    // การรับและคืนเงินล็อกแค่ออเดอร์ ถ้าไม่ล็อกด้วย ยอดอาจเปลี่ยนหลังตรวจ
    await lockCustomerOrders(tx, id)

    const openOrders = await tx.order.count({
      where: { customerId: id, status: { notIn: ["COMPLETED", "CANCELLED"] } },
    })
    if (openOrders > 0) {
      throw new AppError(409, `ลบไม่ได้ เพราะมีออเดอร์ที่ยังไม่จบ ${openOrders} รายการ`)
    }

    // หลังลบจะไม่เหลือชื่อและเบอร์ไว้ตามเรื่องเงิน คนลบจึงต้องเคยเห็นทุกออเดอร์ที่ยังค้าง
    const openMoneyOrders = await findOpenMoneyOrders(tx, id)
    if (openMoneyOrders.some((order) => !shownOrderIds.includes(order.id))) {
      throw new AppError(
        409,
        "ยังไม่ได้ลบ เพราะมีออเดอร์ที่ยังมีเงินค้างซึ่งยังไม่ได้แสดงให้เห็น กรุณาตรวจรายการล่าสุดแล้วยืนยันอีกครั้ง",
        undefined,
        openMoneyOrders,
      )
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
