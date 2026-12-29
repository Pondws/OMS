import type { Status } from "@/types/status-type"

type Item = { name: string; status: Status; productCount: number }

/** productCount เป็น 0 ได้ เมื่อ API บอกว่ามีสินค้าแต่ตารางไม่รู้จำนวน เช่น เหลือแต่สินค้าที่ลบแล้ว */
export function getMoveAndDeleteText({ name, status, productCount }: Item, targetLabel?: string) {
  const count = productCount.toLocaleString()
  const products = productCount
    ? `มีสินค้า ${count} ชิ้นใช้หมวดนี้อยู่ เลือกหมวดที่จะย้ายไป`
    : "เลือกหมวดที่จะย้ายสินค้าทั้งหมดในหมวดนี้ไป"
  const hint = status === "ACTIVE" ? " ถ้าปิดใช้งานแทน สินค้าเดิมจะไม่เปลี่ยน แต่เลือกให้สินค้าใหม่ไม่ได้" : ""

  return {
    title: `ลบ "${name}" หรือไม่`,
    description: `${products} รวมสินค้าที่ลบไปแล้วด้วย ลบหมวดแล้วกู้คืนไม่ได้${hint}`,
    targetText: targetLabel
      ? `${productCount ? `สินค้า ${count} ชิ้น` : "สินค้าทั้งหมด"}จะย้ายไป "${targetLabel}"`
      : undefined,
    deleteText: productCount ? `ย้าย ${count} สินค้าแล้วลบ` : "ย้ายสินค้าแล้วลบ",
  }
}
