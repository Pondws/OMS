import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"

export const ORDER_NOT_FOUND = "ไม่พบออเดอร์นี้"

/**
 * ทุกงานที่เปลี่ยนเนื้อหา เงิน หรือสถานะของออเดอร์ต้องล็อกด้วยฟังก์ชันนี้ก่อนอ่านค่าไปตรวจ
 * ลำดับการล็อกคือลูกค้า ออเดอร์ เซ็ต แล้ว SKU ถ้าสลับ สองคำขออาจรอกันเป็นวง
 */
export const lockOrder = async (tx: Prisma.TransactionClient, id: string) => {
  const [order] = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "order" WHERE id = ${id}::uuid FOR UPDATE
  `
  if (!order) throw new AppError(404, ORDER_NOT_FOUND)
}

/** ต้องล็อกลูกค้าก่อน ไม่งั้นอาจมีออเดอร์ใหม่ของลูกค้าคนนี้ที่ไม่ถูกล็อก */
export const lockCustomerOrders = (tx: Prisma.TransactionClient, customerId: string) =>
  tx.$queryRaw`
    SELECT id FROM "order" WHERE customer_id = ${customerId}::uuid ORDER BY id FOR UPDATE
  `
