import { describe, expect, it } from "vitest"

import { cleanDigits, cleanInteger, cleanMoney, cleanPhone, getCleanCaret } from "./clean-input"
import { isMoney } from "./satang"

describe("cleanMoney", () => {
  it.each([
    ["", ""],
    ["1,250.50", "1250.50"],
    ["฿1,250.50 บาท", "1250.50"],
    ["1,234,567", "1234567"],
    ["๑๒๓.๔๕", "123.45"],
    ["12e", "12"],
    ["-5", "5"],
    ["12.", "12."],
    [".5", "0.5"],
    [".", "0."],
    ["007.5", "7.5"],
    ["00", "0"],
    ["1234567890.12", "1234567890.12"],
  ])("%j ได้ %j", (text, expected) => {
    expect(cleanMoney(text)).toBe(expected)
  })

  it.each(["12.345", "1.2.3", ".12.50", "12345678901", "1250,50", "1.250,50"])(
    "%j คงค่าเดิมไว้",
    (text) => {
      expect(cleanMoney(text)).toBeNull()
    },
  )

  it("ค่าที่ยาวที่สุดที่พิมพ์ได้ต้องผ่านการตรวจ", () => {
    expect(isMoney(cleanMoney("9999999999.99")!)).toBe(true)
  })
})

describe("cleanInteger", () => {
  it.each([
    ["1,000", "1000"],
    ["๒๐", "20"],
    ["1e-", "1"],
    ["010", "10"],
    ["0", "0"],
    ["12.", "12"],
  ])("%j ได้ %j", (text, expected) => {
    expect(cleanInteger(5)(text)).toBe(expected)
  })

  it.each(["123456", "10.50", "1.2"])("%j คงค่าเดิมไว้", (text) => {
    expect(cleanInteger(5)(text)).toBeNull()
  })

  it("ไม่กำหนดจำนวนหลักก็ได้", () => {
    expect(cleanInteger()("12345678901234")).toBe("12345678901234")
  })
})

describe("cleanDigits", () => {
  it("เก็บศูนย์ข้างหน้า และตัดข้อความรอบ ๆ", () => {
    expect(cleanDigits(5)("01234")).toBe("01234")
    expect(cleanDigits(5)(" กรุงเทพฯ 10110 ")).toBe("10110")
    expect(cleanDigits(5)("101100")).toBeNull()
  })
})

describe("cleanPhone", () => {
  it.each([
    ["081-234-5678", "081-234-5678"],
    ["081 234 5678", "081 234 5678"],
    ["081–234–5678", "081–234–5678"],
    ["(02) 123 4567", "02 123 4567"],
    ["๐๘๑๒๓๔๕๖๗๘", "0812345678"],
    ["081a", "081"],
    ["+", "+"],
    ["+66 81", "+66 81"],
    ["+66 81-234-5678", "0812345678"],
    ["+66 (0)81 234 5678", "0812345678"],
    ["+6621234567", "021234567"],
  ])("%j ได้ %j", (text, expected) => {
    expect(cleanPhone(text)).toBe(expected)
  })

  it.each(["08123456789", "081-234-5678 9"])("%j ยาวเกิน จึงคงค่าเดิมไว้", (text) => {
    expect(cleanPhone(text)).toBeNull()
  })

  it("พิมพ์ +66 ทีละตัวได้เบอร์เดียวกับการวาง", () => {
    const typed = [..."+66812345678"].reduce((text, key) => cleanPhone(text + key) ?? text, "")
    expect(typed).toBe("0812345678")
  })
})

describe("getCleanCaret", () => {
  it.each([
    ["พิมพ์ตัวอักษรกลางข้อความ", "12a34", 3, "1234", 2],
    ["วางเลขที่มีลูกน้ำที่ท้าย", "1,250.50", 8, "1250.50", 7],
    ["ลบเลขตัวหน้าแล้วเหลือศูนย์", "050", 0, "50", 0],
    ["เติมศูนย์หน้าจุด", ".50", 1, "0.50", 2],
    ["เลขไทย", "1๒3", 2, "123", 2],
  ])("%s", (_, raw, caret, cleaned, expected) => {
    expect(getCleanCaret(raw, caret, cleaned)).toBe(expected)
  })
})
