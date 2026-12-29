import { expect, it } from "vitest"

import { getMoveAndDeleteText } from "./product-category.delete-text"

const item = { name: "เค้ก", status: "ACTIVE" as const, productCount: 1200 }

it("รู้จำนวน ปุ่มและคำอธิบายบอกจำนวน", () => {
  const text = getMoveAndDeleteText(item)
  expect(text.title).toBe('ลบ "เค้ก" หรือไม่')
  expect(text.description).toContain("มีสินค้า 1,200 ชิ้น")
  expect(text.deleteText).toBe("ย้าย 1,200 สินค้าแล้วลบ")
})

it("ไม่รู้จำนวน ไม่แสดงตัวเลขใดเลย", () => {
  const text = getMoveAndDeleteText({ ...item, productCount: 0 })
  expect(text.description + text.deleteText).not.toMatch(/\d/)
  expect(text.deleteText).toBe("ย้ายสินค้าแล้วลบ")
})

it("เลือกปลายทางแล้ว บอกว่าสินค้าจะไปอยู่หมวดไหน", () => {
  expect(getMoveAndDeleteText(item).targetText).toBeUndefined()
  expect(getMoveAndDeleteText(item, "เค้ก › ผลไม้").targetText).toBe(
    'สินค้า 1,200 ชิ้นจะย้ายไป "เค้ก › ผลไม้"',
  )
  expect(getMoveAndDeleteText({ ...item, productCount: 0 }, "ผลไม้").targetText).toBe(
    'สินค้าทั้งหมดจะย้ายไป "ผลไม้"',
  )
})

it("แนะนำให้ปิดใช้งานแทนเฉพาะหมวดที่เปิดอยู่", () => {
  expect(getMoveAndDeleteText(item).description).toContain("ปิดใช้งานแทน")
  expect(getMoveAndDeleteText({ ...item, status: "INACTIVE" }).description).not.toContain("ปิดใช้งาน")
})
