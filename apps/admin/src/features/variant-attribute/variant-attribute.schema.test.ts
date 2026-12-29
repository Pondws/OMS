import { describe, expect, it } from "vitest"

import {
  shouldLoadData,
  toFormValues,
  toPayload,
  variantAttributeSchema,
} from "./variant-attribute.schema"
import type { VariantAttributeType } from "./variant-attribute.types"

const values = (overrides: Record<string, unknown> = {}) => ({
  name: "สี",
  status: "ACTIVE" as const,
  type: "CIRCLE" as const,
  options: [{ name: "แดง", colorHex: "#ff0000" }],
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

const saved: VariantAttributeType.VariantAttributeDetail = {
  id: "a",
  name: "สี",
  type: "CIRCLE",
  status: "ACTIVE",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.123Z",
  options: [
    { id: "2", name: "ดำ", colorHex: "#000000", sortOrder: 2, inUse: false },
    { id: "1", name: "แดง", colorHex: "#FF0000", sortOrder: 1, inUse: true },
  ],
}

describe("toPayload", () => {
  it("ตอนสร้างส่งเฉพาะ field ที่ API รับ ไม่มี id และ updatedAt", () => {
    expect(toPayload(values())).toStrictEqual({
      name: "สี",
      status: "ACTIVE",
      type: "CIRCLE",
      options: [{ name: "แดง", colorHex: "#FF0000" }],
    })
  })

  it("ตอนแก้ไขส่ง updatedAt ที่โหลดมา และ id เฉพาะตัวเลือกเดิม", () => {
    const loaded = toFormValues(saved)
    const edited = { ...loaded, options: [...loaded.options, { name: "ขาว", colorHex: "#ffffff" }] }

    // ฟอร์มส่งค่าที่ผ่าน schema แล้ว ซึ่งตัด field ที่ไม่ได้ประกาศทิ้ง
    expect(toPayload(variantAttributeSchema.parse(edited))).toStrictEqual({
      name: "สี",
      status: "ACTIVE",
      type: "CIRCLE",
      updatedAt: "2026-01-02T00:00:00.123Z",
      options: [
        { id: "1", name: "แดง", colorHex: "#FF0000" },
        { id: "2", name: "ดำ", colorHex: "#000000" },
        { name: "ขาว", colorHex: "#FFFFFF" },
      ],
    })
  })

  it("แบบข้อความส่งสีเป็น null", () => {
    expect(toPayload({ ...values(), type: "TEXT" }).options).toEqual([
      { name: "แดง", colorHex: null },
    ])
  })
})

describe("shouldLoadData", () => {
  const newer = { ...saved, updatedAt: "2026-01-03T00:00:00.000Z" }

  it("โหลดครั้งแรก และเมื่อมีข้อมูลใหม่โดยยังไม่ได้แก้อะไร", () => {
    expect(shouldLoadData(saved, undefined, false)).toBe(true)
    expect(shouldLoadData(newer, saved.updatedAt, false)).toBe(true)
  })

  it("ไม่ทับสิ่งที่กำลังพิมพ์ แม้มีข้อมูลใหม่", () => {
    expect(shouldLoadData(newer, saved.updatedAt, true)).toBe(false)
  })

  it("ข้อมูลเดิมไม่โหลดซ้ำ", () => {
    expect(shouldLoadData(saved, saved.updatedAt, false)).toBe(false)
  })
})
