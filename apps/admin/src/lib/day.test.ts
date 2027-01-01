import { describe, expect, it } from "vitest"

import {
  formatThaiDateTime,
  formatThaiDay,
  parseDay,
  shiftDay,
  toDay,
  toThaiDateTime,
  toThaiDay,
  validDayRange,
  withValidDayRange,
} from "./day"

describe("วันที่แบบ YYYY-MM-DD", () => {
  it("แปลงวันที่จากปฏิทินไปกลับได้วันเดิม ไม่ขึ้นกับเขตเวลาของเบราว์เซอร์", () => {
    const date = new Date(2026, 2, 5)
    expect(toDay(date)).toBe("2026-03-05")
    expect(parseDay("2026-03-05")).toEqual(date)
  })

  it.each([undefined, "", "abc", "2026-02-30", "2026-03-05T00:00:00.000Z"])(
    "%s ใน URL ไม่ใช่วันที่",
    (value) => expect(parseDay(value)).toBeUndefined(),
  )
})

describe("shiftDay", () => {
  it.each([
    ["2026-12-31", 1, "2027-01-01"],
    ["2027-03-01", -1, "2027-02-28"],
  ])("%s เลื่อน %i วันได้ %s", (day, days, expected) => {
    expect(shiftDay(day, days)).toBe(expected)
  })
})

describe("validDayRange", () => {
  it("เก็บช่วงที่ API รับ", () => {
    const range = { startDate: "2000-01-01", endDate: "2100-12-31" }
    expect(validDayRange(range)).toEqual(range)
  })

  it.each([
    { startDate: "2026-12-01", endDate: "" },
    { startDate: "", endDate: "2026-12-01" },
    { startDate: "2026-12-02", endDate: "2026-12-01" },
    { startDate: "2026-02-30", endDate: "2026-12-01" },
    { startDate: "1999-12-31", endDate: "2026-12-01" },
    { startDate: "2026-12-01", endDate: "2101-01-01" },
  ])("%o ที่ API ไม่รับ ได้ช่วงว่าง", (range) => {
    expect(validDayRange(range)).toEqual({ startDate: "", endDate: "" })
  })
})

describe("formatThaiDateTime", () => {
  it("แสดงเวลาไทยเสมอ", () => {
    expect(formatThaiDateTime("2026-03-10T16:59:59.999Z")).toBe("10/03/2026 23:59")
    expect(formatThaiDateTime("2026-03-10T17:00:00.000Z")).toBe("11/03/2026 00:00")
  })
})

it("formatThaiDay แสดงวันตามเวลาไทย", () => {
  expect(formatThaiDay("2026-03-10T16:59:59.999Z")).toBe("10/03/2026")
  expect(formatThaiDay("2026-03-10T17:00:00.000Z")).toBe("11/03/2026")
})

describe("วันและเวลาไทย", () => {
  it("วันนี้เปลี่ยนตอนเที่ยงคืนไทย ไม่ใช่เที่ยงคืนของเครื่อง", () => {
    expect(toThaiDay(Date.parse("2026-03-10T16:59:59.999Z"))).toBe("2026-03-10")
    expect(toThaiDay(Date.parse("2026-03-10T17:00:00.000Z"))).toBe("2026-03-11")
  })

  it("วันและเวลาที่กรอกเป็นเวลาไทยเสมอ", () => {
    const value = toThaiDateTime("2026-03-11", "00:30")
    expect(value).toBe("2026-03-11T00:30:00+07:00")
    expect(formatThaiDateTime(value)).toBe("11/03/2026 00:30")
  })
})

it("ลิงก์เก่าที่ช่วงวันมีเวลาติดมา ไม่กรองตามวันที่ แต่ค่าอื่นยังอยู่", () => {
  const values = { page: 2, dateType: "updatedAt", startDate: "2026-12-01", endDate: "2026-12-02" }
  expect(withValidDayRange(values)).toEqual(values)
  expect(withValidDayRange({ ...values, endDate: "2026-12-02T16:59:59.999Z" })).toEqual({
    ...values,
    startDate: "",
    endDate: "",
  })
})
