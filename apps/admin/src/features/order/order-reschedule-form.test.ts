import { describe, expect, it } from "vitest"

import {
  checkReschedule,
  getRescheduledText,
  isPastTime,
  toRescheduleBody,
  toRescheduleValues,
} from "./order-reschedule-form"

// 21/12/2026 00:30 ตามเวลาไทย ซึ่งยังเป็นวันที่ 20 ตามเวลา UTC
const NOW = Date.parse("2026-12-20T17:30:00.000Z")
const DUE = "2026-12-22T04:00:00.000Z"
const values = { day: "2026-12-23", time: "11:00", reason: "ลูกค้าติดธุระ" }

describe("toRescheduleValues", () => {
  it("เริ่มจากนัดเดิมตามเวลาไทย", () => {
    expect(toRescheduleValues(DUE, NOW)).toEqual({ day: "2026-12-22", time: "11:00", reason: "" })
  })

  it("นัดที่ผ่านไปแล้วเหลือแค่เวลา ให้เลือกวันเอง", () => {
    expect(toRescheduleValues("2026-12-20T09:00:00.000Z", NOW)).toMatchObject({
      day: "",
      time: "16:00",
    })
  })
})

describe("checkReschedule", () => {
  it("ครบแล้วไม่มีข้อผิดพลาด วันนี้และวันเดิมที่เปลี่ยนแค่เวลาก็ใช้ได้", () => {
    expect(checkReschedule(values, DUE, NOW)).toEqual({})
    expect(checkReschedule({ ...values, day: "2026-12-21" }, DUE, NOW)).toEqual({})
    expect(checkReschedule({ ...values, day: "2026-12-22", time: "12:00" }, DUE, NOW)).toEqual({})
  })

  it.each([
    ["ไม่เลือกวัน", { day: "" }, "day"],
    ["ก่อนวันนี้ตามเวลาไทย", { day: "2026-12-20" }, "day"],
    ["ตรงกับนัดเดิม", { day: "2026-12-22" }, "day"],
    ["ไม่มีเวลา", { time: "" }, "time"],
    ["ไม่มีเหตุผล", { reason: " " }, "reason"],
    ["เหตุผลยาวเกิน", { reason: "ก".repeat(201) }, "reason"],
  ])("%s", (_label, change, field) => {
    expect(Object.keys(checkReschedule({ ...values, ...change }, DUE, NOW))).toEqual([field])
  })
})

it("เตือนเมื่อเลือกเวลาของวันนี้ที่ผ่านไปแล้ว", () => {
  expect(isPastTime({ ...values, day: "2026-12-21", time: "00:10" }, NOW)).toBe(true)
  expect(isPastTime({ ...values, day: "2026-12-21", time: "00:40" }, NOW)).toBe(false)
  expect(isPastTime({ ...values, day: "2026-12-21", time: "" }, NOW)).toBe(false)
  expect(isPastTime(values, NOW)).toBe(false)
})

it("ส่งเวลาพร้อมเขตเวลาไทย เวอร์ชันที่เห็น และเหตุผลที่ตัดช่องว่างแล้ว", () => {
  expect(toRescheduleBody({ updatedAt: "v1" }, { ...values, reason: " ติดธุระ " })).toEqual({
    updatedAt: "v1",
    dueAt: "2026-12-23T11:00:00+07:00",
    reason: "ติดธุระ",
  })
})

it("บอกนัดใหม่ และบอกด้วยถ้ามีคนเปลี่ยนต่อไปแล้ว", () => {
  const sent = "2026-12-23T11:00:00+07:00"
  expect(getRescheduledText(1042, sent, "2026-12-23T04:00:00.000Z")).toBe(
    "เลื่อนนัด #1042 เป็น 23/12/2026 11:00 แล้ว",
  )
  expect(getRescheduledText(1042, sent, DUE)).toBe(
    "เลื่อนนัด #1042 เป็น 23/12/2026 11:00 แล้ว ตั้งแต่ครั้งก่อน แต่มีคนเปลี่ยนต่อ ตอนนี้นัด 22/12/2026 11:00",
  )
})
