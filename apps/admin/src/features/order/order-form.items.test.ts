import { describe, expect, it } from "vitest"

import { customItem, sellableSku, skuItem } from "./order-form.fixtures"
import { acceptPrice, addSku, applyRefusals, canAcceptPrice, getShortage } from "./order-form.items"

describe("addSku", () => {
  it("เพิ่มเป็น 1 ชิ้น ยอดที่ขายได้หักยอดจองแล้ว", () => {
    expect(addSku([], sellableSku())).toEqual([skuItem({ quantity: "1", available: 3 })])
  })

  it("สินค้าเดิมเพิ่มจำนวนในบรรทัดเดิม และใช้สต็อกล่าสุด", () => {
    const items = addSku([customItem(), skuItem()], sellableSku({ stock: 9 }))
    expect(items).toEqual([customItem(), skuItem({ quantity: "3", available: 7 })])
  })

  it("จำนวนที่กรอกค้างไว้ไม่ถูกต้อง เริ่มนับใหม่จาก 1 และไม่เกินที่ API รับ", () => {
    expect(addSku([skuItem({ quantity: "" })], sellableSku())[0].quantity).toBe("1")
    expect(addSku([skuItem({ quantity: "10000" })], sellableSku())[0].quantity).toBe("10000")
  })

  it("เพิ่มซ้ำแล้วราคาไม่เท่าเดิม ต้องให้ยอมรับก่อน ไม่เปลี่ยนให้เอง", () => {
    const [item] = addSku([skuItem()], sellableSku({ price: "480.00" }))
    expect(item).toMatchObject({
      unitPrice: "450.00",
      refusal: { reason: "PRICE_CHANGED", currentPrice: "480.00" },
    })
  })
})

describe("ราคาหรือสถานะเปลี่ยนระหว่างกรอก", () => {
  const items = [customItem(), skuItem(), skuItem({ key: "sku-2", skuId: "sku-2" })]

  it("ทำเครื่องหมายเฉพาะสินค้าที่เปลี่ยน ค่าที่กรอกอยู่ครบ", () => {
    const refusal = { reason: "PRICE_CHANGED", currentPrice: "480.00" } as const
    expect(applyRefusals(items, [{ index: 2, skuId: "sku-2", ...refusal }])).toEqual([
      items[0],
      items[1],
      { ...items[2], refusal },
    ])
  })

  it("ยอมรับแล้วใช้ราคาใหม่", () => {
    const changed = skuItem({ refusal: { reason: "PRICE_CHANGED", currentPrice: "480.00" } })
    expect(acceptPrice([customItem(), changed], "sku-1")).toEqual([
      customItem(),
      skuItem({ unitPrice: "480.00" }),
    ])
  })

  it("สินค้าที่ปิดการขายยอมรับไม่ได้แม้มีราคา ต้องลบออก", () => {
    const refusal = { reason: "INACTIVE", currentPrice: "480.00" } as const
    expect(canAcceptPrice(refusal)).toBe(false)
    const inactive = [skuItem({ refusal })]
    expect(acceptPrice(inactive, "sku-1")).toEqual(inactive)
  })
})

describe("getShortage", () => {
  it.each([
    ["พอดี", skuItem({ quantity: "3", available: 3 }), 0],
    ["ขาด", skuItem({ quantity: "5", available: 3 }), 2],
    ["ถูกจองเกินสต็อกไปแล้ว ขาดทั้งจำนวนที่สั่ง", skuItem({ quantity: "2", available: -4 }), 2],
    ["เค้กสั่งทำไม่มีสต็อก", customItem({ quantity: "9" }), 0],
  ])("%s", (_label, item, shortage) => expect(getShortage(item)).toBe(shortage))
})
