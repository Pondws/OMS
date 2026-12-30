import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"

export const CUSTOMER_NOT_FOUND = "ไม่พบลูกค้าคนนี้"

/** ใช้เมื่อต้องตัดสินเองว่าจะทำอย่างไรกับลูกค้าที่ถูกลบ นอกนั้นใช้ `lockCustomer` */
export const lockCustomerRow = async (tx: Prisma.TransactionClient, id: string) => {
  const [customer] = await tx.$queryRaw<{ isErased: boolean }[]>`
    SELECT deleted_at IS NOT NULL AS "isErased" FROM customer WHERE id = ${id}::uuid FOR UPDATE
  `
  return customer as { isErased: boolean } | undefined
}

/**
 * ทุกงานที่ขึ้นกับว่าลูกค้ายังอยู่ เช่น แก้ที่อยู่หรือสร้างออเดอร์ ต้องล็อกด้วยฟังก์ชันนี้ก่อน
 * ไม่งั้นออเดอร์ที่สร้างสวนกับการลบจะเหลือข้อมูลส่วนตัวไว้
 */
export const lockCustomer = async (tx: Prisma.TransactionClient, id: string) => {
  const customer = await lockCustomerRow(tx, id)
  if (!customer || customer.isErased) throw new AppError(404, CUSTOMER_NOT_FOUND)
}
