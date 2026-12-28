import { describe, expect, it } from "vitest"

import { toPayload, variantAttributeSchema } from "./variant-attribute.schema"

const values = (overrides: Record<string, unknown> = {}) => ({
  name: "สี",
  status: "ACTIVE" as const,
  type: "CIRCLE" as const,
  options: [{ id: "1", name: "แดง", colorHex: "#ff0000" }],
  ...overrides,
})
const isValid = (overrides: Record<string, unknown>) =>
  variantAttributeSchema.safeParse(values(overrides)).success

const options = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ name: `ค่า ${i}`, colorHex: "#000000" }))

describe("variantAttributeSchema", () => {
  it.each([
    ["ชื่อ 100 ตัว", { name: "ก".repeat(100) }, true],
    ["ชื่อ 101 ตัว", { name: "ก".repeat(101) }, false],
    ["ชื่อค่า 101 ตัว", { options: [{ name: "ก".repeat(101), colorHex: "#000000" }] }, false],
    ["50 ค่า", { options: options(50) }, true],
    ["51 ค่า", { options: options(51) }, false],
  ])("%s", (_label, overrides, expected) => {
    expect(isValid(overrides)).toBe(expected)
  })
})

describe("toPayload", () => {
  it("ส่งเฉพาะ field ที่ API รับ", () => {
    expect(toPayload(values()).options).toEqual([{ name: "แดง", colorHex: "#FF0000" }])
  })

  it("แบบข้อความส่งสีเป็น null", () => {
    expect(toPayload({ ...values(), type: "TEXT" }).options).toEqual([
      { name: "แดง", colorHex: null },
    ])
  })
})
