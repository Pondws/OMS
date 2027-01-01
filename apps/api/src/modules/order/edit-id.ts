import { createHash } from "node:crypto"

import type { Actor } from "../payment/order-ledger"

/**
 * id ของประวัติคำนวณจากคนแก้ เวอร์ชันเดิม และเนื้อหา คำขอเดิมที่คำตอบหายจึงหาเจอว่าสำเร็จไปแล้ว
 * แม้มีคนแก้ต่อจนเนื้อหาในออเดอร์ไม่เหมือนที่ส่งมา
 */
export const editIdOf = (actor: Actor, orderId: string, body: { updatedAt: Date }) => {
  const hex = createHash("sha256")
    .update(JSON.stringify([actor.id, orderId, body]))
    .digest("hex")
  // รูปแบบ UUID รุ่น 8 ซึ่งใช้กับค่าที่กำหนดเอง
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `8${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-")
}
