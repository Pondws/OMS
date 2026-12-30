import { describe, expect, it } from "vitest"

import { DEFAULT_VALUES } from "./product.const"
import { productSchema } from "./product.schema"

const sku = { ...DEFAULT_VALUES.skus[0], sku: "CHOC-1", price: "1.00" }
const option = (i: number) => ({ label: `${i}`, value: `${i}` })

const isValid = (overrides: Record<string, unknown>) =>
  productSchema.safeParse({
    ...DEFAULT_VALUES,
    name: "เค้ก",
    slug: "cake",
    category: option(1),
    images: [{ url: "x", path: "x" }],
    skus: [sku],
    ...overrides,
  }).success

describe("productSchema", () => {
  it.each([
    ["ข้อมูลครบ", {}, true],
    ["ราคา 0", { skus: [{ ...sku, price: "0" }] }, false],
    ["ราคา 0.01", { skus: [{ ...sku, price: "0.01" }] }, true],
    ["ไม่กรอกราคาก่อนลด", { skus: [{ ...sku, compareAtPrice: "" }] }, true],
    ["SKU ใหม่สต็อกเกินกำหนด", { skus: [{ ...sku, stock: 1_000_001 }] }, false],
    ["SKU เดิมสต็อกเกินกำหนด", { skus: [{ ...sku, id: "1", stock: 1_000_001 }] }, true],
    ["ชื่อมองไม่เห็น", { name: "\u200b" }, false],
    ["รายละเอียดหลายบรรทัด", { description: "ก\nข" }, true],
    ["แท็ก 51 รายการ", { tags: Array.from({ length: 51 }, (_, i) => option(i)) }, false],
  ])("%s", (_label, overrides, expected) => {
    expect(isValid(overrides)).toBe(expected)
  })

  it.each([
    [" ck-str ", "CK-STR"],
    ["  ", ""],
    ["A".repeat(20), "A".repeat(20)],
  ])("รหัสนำหน้า SKU %j ได้ %j", (value, expected) => {
    expect(productSchema.shape.skuPrefix.parse(value)).toBe(expected)
  })

  it.each(["CK-", "-CK", "CK--STR", "CK STR", "เค้ก", "ß", "A".repeat(21)])(
    "รหัสนำหน้า SKU ใช้ไม่ได้: %j",
    (value) => {
      const result = productSchema.shape.skuPrefix.safeParse(value)
      expect(result.error?.issues[0].message).toBe("ใช้ได้เฉพาะ A–Z 0–9 และ - คั่นกลาง ไม่เกิน 20 ตัว")
    },
  )

  it("ราคาก่อนลดผิดรูปแบบได้ข้อความภาษาไทย", () => {
    const result = productSchema.shape.skus.element.safeParse({ ...sku, compareAtPrice: "abc" })
    expect(result.error?.issues.map((i) => i.message)).toContain("รูปแบบราคาไม่ถูกต้อง")
  })
})
