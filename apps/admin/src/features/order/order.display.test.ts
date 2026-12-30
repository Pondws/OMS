import { describe, expect, it } from "vitest"

import { findCancellation, getActivityTitle, getOrderSteps, isOverdue } from "./order.display"
import type { OrderType } from "./order.types"

const activity = (override: Partial<OrderType.Activity>): OrderType.Activity => ({
  id: "a",
  type: "STATUS_CHANGED",
  fromStatus: null,
  toStatus: null,
  note: null,
  createdAt: "2026-12-18T09:00:00.000Z",
  createdBy: null,
  ...override,
})

describe("isOverdue", () => {
  const dueAt = "2026-12-20T09:00:00.000Z"
  const due = Date.parse(dueAt)

  it("เลยเมื่อผ่านเวลาไปแล้ว ไม่ใช่ตอนถึงเวลาพอดี", () => {
    expect(isOverdue({ dueAt, status: "PENDING" }, due)).toBe(false)
    expect(isOverdue({ dueAt, status: "PENDING" }, due + 1)).toBe(true)
  })

  it.each([
    ["CONFIRMED", true],
    ["IN_PRODUCTION", true],
    ["READY", true],
    ["COMPLETED", false],
    ["CANCELLED", false],
  ] as const)("สถานะ %s ที่เลยเวลา = %s", (status, expected) => {
    expect(isOverdue({ dueAt, status }, due + 1)).toBe(expected)
  })
})

describe("getOrderSteps", () => {
  const steps = (
    status: OrderType.Status,
    itemType: "SKU" | "CUSTOM" = "CUSTOM",
    activities: OrderType.Activity[] = [],
  ) =>
    getOrderSteps({ status, items: [{ type: itemType }], activities }).map(({ status, state }) => [
      status,
      state,
    ])

  it("บอกขั้นที่ผ่านแล้ว ขั้นนี้ และขั้นถัดไป", () => {
    expect(steps("IN_PRODUCTION")).toEqual([
      ["PENDING", "done"],
      ["CONFIRMED", "done"],
      ["IN_PRODUCTION", "current"],
      ["READY", "upcoming"],
      ["COMPLETED", "upcoming"],
    ])
  })

  it("สำเร็จแล้วทุกขั้นผ่านหมด", () => {
    expect(steps("COMPLETED").every(([, state]) => state === "done")).toBe(true)
  })

  it("ไม่มีเค้กสั่งทำและไม่ได้ผลิต ไม่แสดงขั้นผลิตว่าผ่านแล้ว", () => {
    expect(steps("READY", "SKU").map(([status]) => status)).toEqual([
      "PENDING",
      "CONFIRMED",
      "READY",
      "COMPLETED",
    ])
  })

  it("ไม่มีเค้กสั่งทำแต่ผลิตจริง ยังแสดงขั้นผลิต", () => {
    expect(steps("IN_PRODUCTION", "SKU")).toContainEqual(["IN_PRODUCTION", "current"])
    expect(steps("READY", "SKU", [activity({ toStatus: "IN_PRODUCTION" })])).toContainEqual([
      "IN_PRODUCTION",
      "done",
    ])
  })
})

describe("ประวัติ", () => {
  it("เปลี่ยนสถานะบอกทั้งสถานะเดิมและใหม่", () => {
    expect(getActivityTitle(activity({ fromStatus: "PENDING", toStatus: "CONFIRMED" }))).toBe(
      "เปลี่ยนสถานะจากรอยืนยันเป็นยืนยันแล้ว",
    )
  })

  it("แบบอื่นใช้ข้อความของชนิดนั้น", () => {
    expect(getActivityTitle(activity({ type: "CREATED" }))).toBe("สร้างออเดอร์")
  })

  it("หาการยกเลิกได้ และไม่มีเมื่อยังไม่ยกเลิก", () => {
    const cancelled = activity({ toStatus: "CANCELLED", note: "ลูกค้าเปลี่ยนใจ" })
    expect(findCancellation([activity({ type: "NOTE" }), cancelled])).toBe(cancelled)
    expect(findCancellation([activity({ toStatus: "CONFIRMED" })])).toBeUndefined()
  })
})
