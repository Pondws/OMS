import type { Prisma } from "../../../generated/prisma/client"
import { eraseRescheduleReasons } from "./reschedule-note"

export const ERASED = "ลบแล้ว"

/** ผู้เรียกต้องล็อกออเดอร์แล้ว */
export const eraseOrderFields = async (
  tx: Prisma.TransactionClient,
  where: Prisma.OrderWhereInput,
): Promise<void> => {
  const personalFields = {
    customerName: null,
    customerPhone: null,
    postalCode: null,
    allergyNote: null,
    instructions: null,
  }
  await tx.order.updateMany({
    where: { AND: [where, { fulfillment: "PICKUP" }] },
    data: { ...personalFields, recipientName: null, recipientPhone: null, address: null },
  })
  // order_delivery_check บังคับให้สามช่องนี้มีค่าเมื่อเป็นการจัดส่ง
  await tx.order.updateMany({
    where: { AND: [where, { fulfillment: "DELIVERY" }] },
    data: { ...personalFields, recipientName: ERASED, recipientPhone: ERASED, address: ERASED },
  })
  // เหตุผลของการเปลี่ยนสถานะและการเงินเก็บไว้เป็นหลักฐาน จึงล้างเฉพาะบันทึกภายในและเหตุผลที่เลื่อนนัด
  await tx.orderActivity.updateMany({
    where: { type: "NOTE", order: where },
    data: { note: null },
  })
  await eraseRescheduleReasons(tx, where)
}
