import { describe, expect, it } from "vitest"

import { isMoney, satangToText, toSatang } from "./satang"

describe("toSatang", () => {
  it.each([
    ["350", BigInt(35000)],
    ["350.5", BigInt(35050)],
    [" 0.07 ", BigInt(7)],
    ["9999999999.99", BigInt("999999999999")],
  ])("%s", (text, satang) => expect(toSatang(text)).toBe(satang))

  it.each(["", "-1", "1,500", "1.234", "abc", "12345678901"])("%s ไม่ใช่จำนวนเงิน", (text) => {
    expect(isMoney(text)).toBe(false)
    expect(toSatang(text)).toBe(BigInt(0))
  })
})

it("แปลงกลับเป็นข้อความทศนิยม 2 ตำแหน่ง", () => {
  expect(satangToText(BigInt(35050))).toBe("350.50")
  expect(satangToText(BigInt(7))).toBe("0.07")
  expect(satangToText(BigInt(-7))).toBe("-0.07")
  expect(satangToText(BigInt(-35050))).toBe("-350.50")
})

it("บวกแล้วไม่คลาดเคลื่อนแบบทศนิยมฐานสอง", () => {
  expect(satangToText(toSatang("0.10") + toSatang("0.20"))).toBe("0.30")
})
