import { describe, expect, it } from "vitest"

import { defineModule } from "./define-module"
import { getDeleteDialogText } from "./delete-dialog-text"

const config = defineModule("แท็กสินค้า", {
  key: "product-tag",
  path: "/products/tags",
  feature: "product",
})
const item = { name: "ขายดี", status: "ACTIVE" as const, productCount: 9 }

describe("getDeleteDialogText", () => {
  it.each([true, false])("ไม่มีสินค้าใช้ ลบได้ปกติ (canDetach=%s)", (canDetach) => {
    const text = getDeleteDialogText(config, { ...item, productCount: 0 }, canDetach)
    expect(text.title).toContain("ขายดี")
    expect(text.deleteText).toBe("ลบแท็กสินค้า")
  })

  it("มีสินค้าใช้และหลุดได้ ปุ่มลบบอกจำนวน", () => {
    const text = getDeleteDialogText(config, item, true)
    expect(text.description).toContain("หลุดจากสินค้า 9 ชิ้น")
    expect(text.deleteText).toBe("ลบจาก 9 สินค้า")
  })

  it("มีสินค้าใช้และหลุดไม่ได้ ไม่มีปุ่มลบ", () => {
    const text = getDeleteDialogText(config, item, false)
    expect(text.title).toBe('ลบ "ขายดี" ไม่ได้')
    expect(text.deleteText).toBeUndefined()
  })

  it("มีหมวดย่อย ลบไม่ได้แม้ไม่มีสินค้า และบอกให้ย้ายหรือลบหมวดย่อยก่อน", () => {
    const text = getDeleteDialogText(config, { ...item, productCount: 0, childCount: 2 }, false)
    expect(text.title).toBe('ลบ "ขายดี" ไม่ได้')
    expect(text.description).toContain("ต้องย้ายหรือลบหมวดย่อยก่อน ตอนนี้มี 2 หมวด")
    expect(text.deleteText).toBeUndefined()
  })

  it("ปิดใช้งานอยู่แล้ว ไม่แนะนำให้ปิดใช้งาน", () => {
    const text = getDeleteDialogText(config, { ...item, status: "INACTIVE" }, true)
    expect(text.description).not.toContain("ปิดใช้งาน")
  })

  describe("สินค้า", () => {
    const product = defineModule("สินค้า", {
      key: "product",
      path: "/products",
      feature: "product",
    })
    const cake = { name: "เค้กส้ม", status: "ACTIVE" as const, skuCount: 3, remainingStock: 1200 }

    it("บอกจำนวน SKU กับสต็อกที่เหลือ และแนะนำให้ปิดขายแทน", () => {
      expect(getDeleteDialogText(product, cake, false)).toEqual({
        title: 'ลบ "เค้กส้ม" หรือไม่',
        description:
          "สินค้านี้มี 3 SKU และสต็อกเหลือ 1,200 ชิ้น ลบแล้วกู้คืนไม่ได้ ถ้าปิดขายแทน ข้อมูลและสต็อกจะยังอยู่ครบ",
        deleteText: "ลบสินค้า",
      })
    })

    it("ไม่มีสต็อกเหลือ และปิดขายอยู่แล้ว", () => {
      const text = getDeleteDialogText(
        product,
        { ...cake, status: "INACTIVE", remainingStock: 0 },
        false,
      )
      expect(text.description).toBe("สินค้านี้มี 3 SKU และไม่มีสต็อกเหลือ ลบแล้วกู้คืนไม่ได้")
    })
  })
})
