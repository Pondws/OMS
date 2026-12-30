import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"

export const CUSTOMER_NOT_FOUND = "ไม่พบลูกค้าคนนี้"

/**
 * ทุกงานที่ขึ้นกับว่าลูกค้ายังอยู่ เช่น แก้ที่อยู่หรือสร้างออเดอร์ ต้องล็อกด้วยฟังก์ชันนี้ก่อน
 * ไม่งั้นออเดอร์ที่สร้างสวนกับการลบจะเหลือข้อมูลส่วนตัวไว้
 */
export const lockCustomer = async (tx: Prisma.TransactionClient, id: string) => {
  const [customer] = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM customer WHERE id = ${id}::uuid AND deleted_at IS NULL FOR UPDATE
  `
  if (!customer) throw new AppError(404, CUSTOMER_NOT_FOUND)
}
