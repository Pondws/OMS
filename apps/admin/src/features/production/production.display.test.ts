import { describe, expect, it } from "vitest"

import {
  getDueText,
  getHiddenText,
  getVisibleSteps,
  hasContentChanged,
  isLate,
  isResultStillUnknown,
  isWaitingForReload,
  splitByStatus,
} from "./production.display"
import { listItem, ticket } from "./production.fixtures"

// 20/12/2026 23:30 เวลาไทย
const NOW = Date.parse("2026-12-20T16:30:00.000Z")

describe("getDueText", () => {
  it.each([
    ["2026-12-20T02:00:00.000Z", "วันนี้", "09:00"],
    ["2026-12-20T17:00:00.000Z", "พรุ่งนี้", "00:00"],
    ["2026-12-19T16:59:00.000Z", "เมื่อวาน", "23:59"],
    ["2026-12-25T05:15:00.000Z", "25/12/2026", "12:15"],
  ])("%s เป็น %s %s ตามเวลาไทย", (dueAt, day, time) => {
    expect(getDueText(dueAt, NOW)).toEqual({ day, time })
  })
})

it("เลยกำหนดเฉพาะงานที่ยังไม่เสร็จ", () => {
  const late = new Date(NOW - 1).toISOString()
  expect(isLate({ dueAt: late, status: "CONFIRMED" }, NOW)).toBe(true)
  expect(isLate({ dueAt: late, status: "READY" }, NOW)).toBe(false)
  expect(isLate({ dueAt: new Date(NOW).toISOString(), status: "CONFIRMED" }, NOW)).toBe(false)
})

it("แบ่งรอทำกับกำลังทำ โดยคงลำดับเดิม", () => {
  const tickets = [
    { ...listItem, id: "1" },
    { ...listItem, id: "2", status: "CONFIRMED" as const },
    { ...listItem, id: "3" },
  ]
  expect(splitByStatus(tickets).map((c) => [c.title, c.tickets.map(({ id }) => id)])).toEqual([
    ["รอทำ", ["2"]],
    ["กำลังทำ", ["1", "3"]],
  ])
})

it("บอกเมื่อมีใบงานที่ไม่ได้แสดง", () => {
  expect(getHiddenText(100, 100)).toBeNull()
  expect(getHiddenText(100, 1130)).toContain("100 จาก 1,130 ใบ")
})

it("แสดงขั้นหลักเสมอ ส่วนขั้นอื่นเฉพาะที่กดได้", () => {
  const step = (to: "IN_PRODUCTION" | "READY", isPrimary: boolean, isAllowed: boolean) => ({
    ...ticket.steps[0],
    to,
    isPrimary,
    isAllowed,
  })
  const names = (steps: Parameters<typeof getVisibleSteps>[0]) =>
    getVisibleSteps(steps).map(({ to }) => to)

  // เค้กสั่งทำ: ยังทำเสร็จไม่ได้จนกว่าจะเริ่ม
  expect(names([step("IN_PRODUCTION", true, true), step("READY", false, false)])).toEqual([
    "IN_PRODUCTION",
  ])
  // สินค้าหน้าร้าน: เสร็จได้เลย หรือเริ่มก่อนก็ได้ ขั้นหลักอยู่ท้ายเสมอ
  expect(names([step("READY", true, true), step("IN_PRODUCTION", false, true)])).toEqual([
    "IN_PRODUCTION",
    "READY",
  ])
  expect(names([step("READY", true, false)])).toEqual(["READY"])
})

describe("hasContentChanged", () => {
  it.each([
    ["ออเดอร์ถูกแก้", { editedAt: "2026-12-19T09:00:00.000Z" }],
    ["การแพ้ของลูกค้าเปลี่ยน แม้ updatedAt เท่าเดิม", { customerAllergies: "ถั่ว นม" }],
    ["การแพ้ในออเดอร์เปลี่ยน", { allergyNote: "นม" }],
  ])("%s ต้องให้ครัวตรวจก่อน", (_label, override) => {
    expect(hasContentChanged(ticket, { ...ticket, ...override })).toBe(true)
  })

  it("เปลี่ยนแค่สถานะ สต็อก หรือลิงก์รูป ไม่ต้องตรวจซ้ำ", () => {
    const next = {
      ...ticket,
      status: "READY" as const,
      updatedAt: "2026-12-19T09:00:00.000Z",
      steps: [],
      items: [{ ...ticket.items[0], images: [] }],
    }
    expect(hasContentChanged(ticket, next)).toBe(false)
  })
})

it("ถูกปฏิเสธแล้วต้องรอข้อมูลที่โหลดหลังจากนั้นก่อนกดอีก", () => {
  expect(isWaitingForReload(null, 0)).toBe(false)
  expect(isWaitingForReload({ message: "", at: 10 }, 9)).toBe(true)
  expect(isWaitingForReload({ message: "", at: 10 }, 10)).toBe(false)
})

it("ไม่รู้ผลจนกว่าจะเห็นว่าใบงานเปลี่ยนไปแล้ว", () => {
  const body = { from: "IN_PRODUCTION", to: "READY", updatedAt: ticket.updatedAt } as const
  expect(isResultStillUnknown(null, ticket)).toBe(false)
  expect(isResultStillUnknown(body, ticket)).toBe(true)
  const moved = { ...ticket, updatedAt: "2026-12-18T09:00:00.001Z" }
  expect(isResultStillUnknown(body, moved)).toBe(false)
})
