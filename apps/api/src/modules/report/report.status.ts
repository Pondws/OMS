import { Prisma, type OrderStatus } from "../../../generated/prisma/client"
import type { Period } from "./report.range"

/**
 * ใช้กับตาราง `order_activity AS activity`
 * สำเร็จและยกเลิกเปลี่ยนต่อไม่ได้ แต่ละออเดอร์จึงเข้าสถานะนี้ได้ครั้งเดียว
 */
export const enteredStatus = (status: OrderStatus, { from, to }: Period) => Prisma.sql`
  activity.type = 'STATUS_CHANGED' AND activity.to_status = ${status}::order_status
  AND activity.created_at >= ${from} AND activity.created_at < ${to}
`
