import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"

export const ORDER_NOT_FOUND = "ไม่พบออเดอร์นี้"

/**
 * ทุกงานที่เปลี่ยนเนื้อหา เงิน หรือสถานะของออเดอร์ต้องล็อกด้วยฟังก์ชันนี้ก่อนอ่านค่าไปตรวจ
 * ลำดับการล็อกคือลูกค้า ออเดอร์ แล้ว SKU ถ้าสลับ สองคำขออาจรอกันเป็นวง
 */
export const lockOrder = async (tx: Prisma.TransactionClient, id: string) => {
  const [order] = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "order" WHERE id = ${id}::uuid FOR UPDATE
  `
  if (!order) throw new AppError(404, ORDER_NOT_FOUND)
}
