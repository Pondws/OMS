import { MAX_STOCK_QUANTITY } from "./inventory.const"
import type { InventoryType } from "./inventory.types"

export const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)

/**
 * คำนวณจำนวนที่เปลี่ยนแบบเดียวกับ backend ไว้แสดงก่อนบันทึก
 * (ตอนบันทึก backend คำนวณใหม่จากสต็อกล่าสุดเสมอ)
 */
export function checkQuantity(type: InventoryType.AdjustType, text: string, stock: number) {
  if (text === "") {
    const message =
      type === "COUNT" ? `ระบบมี ${stock} ชิ้น กรอกจำนวนที่นับได้จริง ระบบจะคำนวณส่วนต่างให้` : null
    return { delta: null, message, isError: false }
  }

  const quantity = Number(text)
  if (!Number.isInteger(quantity) || quantity < 0) {
    return { delta: null, message: "กรอกเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป", isError: true }
  }

  if (quantity > MAX_STOCK_QUANTITY) {
    const max = MAX_STOCK_QUANTITY.toLocaleString("th-TH")
    return { delta: null, message: `กรอกได้ไม่เกิน ${max}`, isError: true }
  }

  if (type === "RESTOCK") {
    if (quantity === 0) return { delta: null, message: "จำนวนต้องมากกว่า 0", isError: true }
    if (stock + quantity > MAX_STOCK_QUANTITY) {
      const max = MAX_STOCK_QUANTITY.toLocaleString("th-TH")
      return { delta: null, message: `สต็อกหลังปรับต้องไม่เกิน ${max}`, isError: true }
    }
    return { delta: quantity, message: null, isError: false }
  }

  if (type === "DAMAGED") {
    if (quantity === 0) return { delta: null, message: "จำนวนต้องมากกว่า 0", isError: true }
    if (quantity > stock)
      return { delta: null, message: `สต็อกมีแค่ ${stock} ชิ้น ลดได้ไม่เกินนี้`, isError: true }
    return { delta: -quantity, message: null, isError: false }
  }

  const delta = quantity - stock
  if (delta === 0) return { delta: null, message: "ตรงกับระบบอยู่แล้ว ไม่ต้องปรับ", isError: false }
  return { delta, message: `ส่วนต่างจากระบบ ${signed(delta)} ชิ้น`, isError: false }
}

/** คำนวณยอดเดิมจากผลของ API เพราะยอดที่หน้าจอเห็นอาจเก่า ถ้ามีคนอื่นปรับไปก่อน */
export const adjustedMessage = (result: {
  stock: number
  movement: Pick<InventoryType.Movement, "delta">
}) => `บันทึกแล้ว: สต็อก ${result.stock - result.movement.delta} → ${result.stock}`
