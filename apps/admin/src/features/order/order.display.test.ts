import { describe, expect, it } from "vitest"

import type { PaymentType } from "@/features/payment"

import {
  findCancellation,
  getActivityTitle,
  getDepositAdvice,
  getOrderSteps,
  isOverdue,
} from "./order.display"
import type { OrderType } from "./order.types"

const activity = (override: Partial<OrderType.Activity>): OrderType.Activity => ({
  id: "a",
  type: "STATUS_CHANGED",
  fromStatus: null,
  toStatus: null,
  note: null,
  createdAt: "2026-12-18T09:00:00.000Z",
  createdBy: null,
  payment: null,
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

describe("ประวัติของเงิน", () => {
  const title = (type: OrderType.Activity["type"], payment: Partial<PaymentType.Summary> = {}) =>
    getActivityTitle(
      activity({
        type,
        payment: { id: "p", kind: "RECEIPT", method: "TRANSFER", amount: "700.50", ...payment },
      }),
    )

  it("เงินโอนที่ยังไม่ตรวจไม่บอกยอด เพราะยอดในรายการอาจถูกแก้ตอนตรวจ", () => {
    expect(title("PAYMENT_RECEIVED")).not.toContain("700.50")
    expect(title("PAYMENT_RECEIVED", { method: "CASH" })).toBe("รับเงินสด ฿700.50")
    expect(title("PAYMENT_CONFIRMED")).toContain("฿700.50")
  })

  it("ยกเลิกรายการบอกว่าเป็นการรับหรือการคืน", () => {
    expect(title("PAYMENT_VOIDED")).toBe("ยกเลิกรายการรับเงิน ฿700.50")
    expect(title("PAYMENT_VOIDED", { kind: "REFUND" })).toBe("ยกเลิกรายการคืนเงิน ฿700.50")
    expect(title("PAYMENT_REFUNDED", { kind: "REFUND", method: "CASH" })).toBe("คืนเงินสด ฿700.50")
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

it.each([
  ["ไม่มีสลิป", "0.00", "กรุณาเก็บเงินเพิ่มจากลูกค้า"],
  ["สลิปพอดี", "300.00", "มีสลิปรอตรวจ ฿300 ถ้าผ่านแล้วมัดจำจะครบ"],
  ["สลิปไม่พอ", "120.50", "มีสลิปรอตรวจ ฿120.50 ถ้าผ่านแล้วยังต้องเก็บเพิ่มอีก ฿179.50"],
])("คำแนะนำเมื่อมัดจำไม่ครบ: %s", (_label, pendingAmount, text) => {
  expect(getDepositAdvice({ depositMissing: "300.00", pendingAmount })).toBe(text)
})
