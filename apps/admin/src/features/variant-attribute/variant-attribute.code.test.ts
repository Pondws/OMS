import { describe, expect, it } from "vitest"

import { getCodeLock, suggestAttributeCode, suggestOptionCode } from "./variant-attribute.code"

describe("getCodeLock", () => {
  const saved = { code: "2LB", inUse: true }

  it("ช่องมีรหัสเดิมที่สินค้าใช้อยู่ แก้ไม่ได้", () => {
    expect(getCodeLock(saved, "2LB")?.readOnly).toBe(true)
    expect(getCodeLock(saved, " 2lb ")?.readOnly).toBe(true)
  })

  it("แก้รหัสไปก่อนรู้ว่ามีสินค้าใช้ ยังพิมพ์กลับได้ และบอกรหัสเดิม", () => {
    const lock = getCodeLock(saved, "3LB")
    expect(lock?.readOnly).toBe(false)
    expect(lock?.reason).toContain("2LB")
    expect(getCodeLock(saved, undefined)?.readOnly).toBe(false)
  })

  it("ยังไม่มีรหัส ไม่มีสินค้าใช้ หรือเป็นรายการใหม่ ไม่ล็อก", () => {
    expect(getCodeLock({ code: null, inUse: true }, "")).toBeUndefined()
    expect(getCodeLock({ code: "2LB", inUse: false }, "2LB")).toBeUndefined()
    expect(getCodeLock(undefined, "2LB")).toBeUndefined()
  })
})

describe("suggestAttributeCode", () => {
  it.each([
    ["Size", "SIZE"],
    [" Cake - size ", "CAKE_SIZE"],
    ["A".repeat(21), "A".repeat(20)],
    [`${"A".repeat(19)} B`, "A".repeat(19)],
    ["ขนาด", ""],
    ["ขนาด 2", ""],
    ["-", ""],
    ["", ""],
  ])("%j ได้ %j", (name, code) => {
    expect(suggestAttributeCode(name)).toBe(code)
  })
})

describe("suggestOptionCode", () => {
  it.each([
    ["2 lb", "2LB"],
    ["12", "12"],
    ["Extra large size", "EXTRALARGE"],
    ["X-Large", "XLARGE"],
    ["extra_small", "EXTRASMALL"],
    ["- _", ""],
    ["2 ปอนด์", ""],
    ["1.5 LB", ""],
    [" ", ""],
  ])("%j ได้ %j", (name, code) => {
    expect(suggestOptionCode(name)).toBe(code)
  })
})
