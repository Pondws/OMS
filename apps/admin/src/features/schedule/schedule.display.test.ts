import { describe, expect, it } from "vitest"

import {
  getAddressText,
  getContact,
  getDayText,
  getHiddenText,
  getMapUrl,
  shiftDay,
  splitByFulfillment,
} from "./schedule.display"
import { stop } from "./schedule.fixtures"

describe("shiftDay", () => {
  it.each([
    ["2026-12-31", 1, "2027-01-01"],
    ["2027-03-01", -1, "2027-02-28"],
  ])("%s เลื่อน %i วันได้ %s", (day, days, expected) => {
    expect(shiftDay(day, days)).toBe(expected)
  })
})

it.each([
  ["2027-01-01", "วันนี้ 01/01/2027"],
  ["2027-01-02", "พรุ่งนี้ 02/01/2027"],
  ["2026-12-31", "เมื่อวาน 31/12/2026"],
  ["2027-01-04", "วันจันทร์ 04/01/2027"],
])("%s แสดงเป็น %s", (day, expected) => {
  expect(getDayText(day, "2027-01-01")).toBe(expected)
})

describe("getContact", () => {
  it("จัดส่งใช้ผู้รับ ไม่ใช่คนสั่ง", () => {
    expect(getContact(stop)).toEqual({ name: "ผู้รับ", phone: "0822222222" })
  })

  it("รับที่ร้านใช้คนสั่ง ซึ่งอาจไม่ได้บอกชื่อหรือเบอร์", () => {
    expect(getContact({ ...stop, fulfillment: "PICKUP" })).toEqual({
      name: "สมใจ",
      phone: "0811111111",
    })
    expect(
      getContact({ ...stop, fulfillment: "PICKUP", customerName: null, customerPhone: null }),
    ).toEqual({ name: null, phone: null })
  })
})

describe("ที่อยู่", () => {
  it("รวมรหัสไปรษณีย์", () => {
    expect(getAddressText(stop)).toBe("1 ถนนสุขุมวิท 10110")
    expect(getAddressText({ ...stop, postalCode: null })).toBe("1 ถนนสุขุมวิท")
  })

  it("รับที่ร้าน หรือล้างข้อมูลลูกค้าไปแล้ว ไม่มีที่อยู่ให้เปิดแผนที่", () => {
    expect(getAddressText({ ...stop, fulfillment: "PICKUP" })).toBeNull()
    expect(getAddressText({ ...stop, recipientPhone: "ลบแล้ว", address: "ลบแล้ว" })).toBeNull()
  })

  it("ลิงก์แผนที่เข้ารหัสอักขระพิเศษ", () => {
    const url = new URL(getMapUrl("12/3 ซอย A&B #4\nชั้น 2"))
    expect(url.origin).toBe("https://www.google.com")
    expect(url.searchParams.get("query")).toBe("12/3 ซอย A&B #4\nชั้น 2")
  })
})

it("มีแต่รับที่ร้านได้กลุ่มเดียว มีจัดส่งด้วยจึงแยกเป็นสองกลุ่ม โดยเรียงตามเดิม", () => {
  const first = { ...stop, id: "1", fulfillment: "PICKUP" as const }
  const second = { ...stop, id: "2" }
  const third = { ...first, id: "3" }
  expect(splitByFulfillment([])).toEqual([])
  expect(splitByFulfillment([first, third])).toEqual([
    { fulfillment: "PICKUP", orders: [first, third] },
  ])
  expect(splitByFulfillment([first, second, third])).toEqual([
    { fulfillment: "PICKUP", orders: [first, third] },
    { fulfillment: "DELIVERY", orders: [second] },
  ])
})

it("บอกจำนวนที่ไม่ได้แสดง เฉพาะเมื่อมี", () => {
  expect(getHiddenText(200, 200)).toBeNull()
  expect(getHiddenText(200, 1202)).toBe("แสดง 200 จาก 1,202 ออเดอร์ เรียงจากเวลานัดก่อน")
})
