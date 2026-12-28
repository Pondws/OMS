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
    ["ชื่อมองไม่เห็น", { name: "\u200b" }, false],
    ["รายละเอียดหลายบรรทัด", { description: "ก\nข" }, true],
    ["แท็ก 51 รายการ", { tags: Array.from({ length: 51 }, (_, i) => option(i)) }, false],
  ])("%s", (_label, overrides, expected) => {
    expect(isValid(overrides)).toBe(expected)
  })

  it("ราคาก่อนลดผิดรูปแบบได้ข้อความภาษาไทย", () => {
    const result = productSchema.shape.skus.element.safeParse({ ...sku, compareAtPrice: "abc" })
    expect(result.error?.issues.map((i) => i.message)).toContain("รูปแบบราคาไม่ถูกต้อง")
  })
})
