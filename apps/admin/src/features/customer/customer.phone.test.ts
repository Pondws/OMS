import { describe, expect, it } from "vitest"

import { formatPhone, getInitialFromSearch } from "./customer.phone"

describe("formatPhone", () => {
  it.each([
    ["0812345678", "081-234-5678"],
    ["021234567", "02-123-4567"],
    ["053123456", "053-123-456"],
    ["123", "123"],
  ])("%s แสดงเป็น %s", (phone, expected) => {
    expect(formatPhone(phone)).toBe(expected)
  })
})

describe("getInitialFromSearch", () => {
  it.each([
    ["081-234 5678", { phone: "0812345678" }],
    ["สมใจ", { name: "สมใจ" }],
    ["som@example.com", { email: "som@example.com" }],
  ])("คำค้น %s เติมลงช่องที่ตรงกัน", (search, expected) => {
    expect(getInitialFromSearch(search)).toEqual(expected)
  })
})
