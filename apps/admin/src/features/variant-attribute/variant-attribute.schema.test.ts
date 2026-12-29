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
  code: "COLOR",
  codeEdited: true,
  status: "ACTIVE" as const,
  type: "CIRCLE" as const,
  options: [{ name: "แดง", code: "RED", codeEdited: true, colorHex: "#ff0000" }],
  ...overrides,
})
const isValid = (overrides: Record<string, unknown>) =>
  variantAttributeSchema.safeParse(values(overrides)).success

const option = (overrides: Record<string, unknown> = {}) => ({
  name: "แดง",
  code: "RED",
  codeEdited: false,
  colorHex: "#000000",
  ...overrides,
})

const options = (count: number) =>
  Array.from({ length: count }, (_, i) => option({ name: `ค่า ${i}`, code: `C${i}` }))

describe("variantAttributeSchema", () => {
  it.each([
    ["ชื่อ 100 ตัว", { name: "ก".repeat(100) }, true],
    ["ชื่อ 101 ตัว", { name: "ก".repeat(101) }, false],
    ["ชื่อค่า 101 ตัว", { options: [option({ name: "ก".repeat(101) })] }, false],
    ["50 ค่า", { options: options(50) }, true],
    ["51 ค่า", { options: options(51) }, false],
  ])("%s", (_label, overrides, expected) => {
    expect(isValid(overrides)).toBe(expected)
  })

  it.each([
    ["ไม่มีรหัสคุณลักษณะ", { code: "" }, ["code"]],
    ["รหัสคุณลักษณะภาษาไทย", { code: "สี" }, ["code"]],
    ["รหัสคุณลักษณะ 21 ตัว", { code: "A".repeat(21) }, ["code"]],
    ["รหัสตัวเลือกมี _", { options: [option({ code: "R_1" })] }, ["options", 0, "code"]],
    ["รหัสตัวเลือก 11 ตัว", { options: [option({ code: "A".repeat(11) })] }, ["options", 0, "code"]],
    [
      "รหัสตัวเลือกซ้ำ ต่างแค่ตัวพิมพ์",
      { options: [option(), option({ name: "ชมพู", code: "red" })] },
      ["options", 1, "code"],
    ],
  ])("%s ผิดที่ช่องนั้น", (_label, overrides, path) => {
    const { error } = variantAttributeSchema.safeParse(values(overrides))
    expect(error?.issues[0].path).toEqual(path)
  })

  it("แปลงรหัสเป็นตัวพิมพ์ใหญ่", () => {
    const parsed = variantAttributeSchema.parse(
      values({ code: " cake_size ", options: [option({ code: "2lb" })] }),
    )
    expect([parsed.code, parsed.options[0].code]).toEqual(["CAKE_SIZE", "2LB"])
  })
})

const saved: VariantAttributeType.VariantAttributeDetail = {
  id: "a",
  name: "สี",
  code: "COLOR",
  type: "CIRCLE",
  status: "ACTIVE",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.123Z",
  inUse: true,
  options: [
    { id: "2", name: "ดำ", code: null, colorHex: "#000000", sortOrder: 2, inUse: false },
    { id: "1", name: "แดง", code: "RED", colorHex: "#FF0000", sortOrder: 1, inUse: true },
  ],
}

describe("toFormValues", () => {
  it("รหัสที่บันทึกแล้วไม่ถูกเติมทับจากชื่อ ส่วนที่ยังว่างเติมได้", () => {
    const { code, codeEdited, options } = toFormValues(saved)
    expect({ code, codeEdited }).toEqual({ code: "COLOR", codeEdited: true })
    expect(options).toMatchObject([
      { code: "RED", codeEdited: true },
      { code: "", codeEdited: false },
    ])
  })
})

describe("toPayload", () => {
  it("ตอนสร้างส่งเฉพาะ field ที่ API รับ ไม่มี id และ updatedAt", () => {
    expect(toPayload(values())).toStrictEqual({
      name: "สี",
      code: "COLOR",
      status: "ACTIVE",
      type: "CIRCLE",
      options: [{ name: "แดง", code: "RED", colorHex: "#FF0000" }],
    })
  })

  it("ตอนแก้ไขส่ง updatedAt ที่โหลดมา และ id เฉพาะตัวเลือกเดิม", () => {
    const loaded = toFormValues(saved)
    const [red, black] = loaded.options
    const white = option({ name: "ขาว", code: "white", colorHex: "#ffffff" })
    const edited = { ...loaded, options: [red, { ...black, code: "BLACK" }, white] }

    // ฟอร์มส่งค่าที่ผ่าน schema แล้ว ซึ่งตัด field ที่ไม่ได้ประกาศทิ้ง
    expect(toPayload(variantAttributeSchema.parse(edited))).toStrictEqual({
      name: "สี",
      code: "COLOR",
      status: "ACTIVE",
      type: "CIRCLE",
      updatedAt: "2026-01-02T00:00:00.123Z",
      options: [
        { id: "1", name: "แดง", code: "RED", colorHex: "#FF0000" },
        { id: "2", name: "ดำ", code: "BLACK", colorHex: "#000000" },
        { name: "ขาว", code: "WHITE", colorHex: "#FFFFFF" },
      ],
    })
  })

  it("แบบข้อความส่งสีเป็น null", () => {
    expect(toPayload({ ...values(), type: "TEXT" }).options).toEqual([
      { name: "แดง", code: "RED", colorHex: null },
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
