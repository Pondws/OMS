import { describe, expect, it } from "vitest"

import {
  checkStatusForm,
  getChangedText,
  getStepText,
  splitSteps,
  toStatusBody,
} from "./order-status-form"
import type { OrderType } from "./order.types"

const step = (override: Partial<OrderType.StatusStep> = {}): OrderType.StatusStep => ({
  to: "CONFIRMED",
  kind: "FORWARD",
  isPrimary: true,
  isAllowed: true,
  blockers: [],
  notices: [],
  needs: [],
  amountToReturn: null,
  ...override,
})
const cancel = step({
  to: "CANCELLED",
  kind: "CANCEL",
  isPrimary: false,
  needs: ["REASON", "STOCK_CHOICE"],
})

it("ปุ่มหลักมีปุ่มเดียว ที่เหลืออยู่ในเมนู รวมขั้นที่ยังทำไม่ได้", () => {
  const blocked = step({ to: "READY", isPrimary: false, isAllowed: false })
  expect(splitSteps([step(), blocked, cancel])).toEqual({
    primary: step(),
    others: [blocked, cancel],
  })
  expect(splitSteps([])).toEqual({ primary: undefined, others: [] })
})

it("ชื่อคำสั่งบอกทิศทาง และขั้นที่ย้อนกลับไม่ได้ต้องเตือน", () => {
  expect(getStepText(step()).action).toBe("ยืนยันออเดอร์")
  expect(getStepText(step({ kind: "BACK" })).action).toBe("ย้อนเป็นยืนยันแล้ว")
  expect(getStepText(cancel).action).toBe("ยกเลิกออเดอร์")
  for (const final of [step({ to: "COMPLETED" }), cancel]) {
    expect(getStepText(final).description).toContain("เปลี่ยนกลับไม่ได้")
  }
  expect(getStepText(step()).description).not.toContain("เปลี่ยนกลับไม่ได้")
})

describe("ค่าที่กรอก", () => {
  it("บังคับเฉพาะสิ่งที่ขั้นนั้นต้องใช้", () => {
    expect(checkStatusForm({ reason: "", stock: "" }, step())).toEqual({})
    const errors = checkStatusForm({ reason: " ", stock: "" }, cancel)
    expect(Object.keys(errors).sort()).toEqual(["reason", "stock"])
    expect(checkStatusForm({ reason: "ลูกค้าเปลี่ยนใจ", stock: "DAMAGED" }, cancel)).toEqual({})
  })

  it("ส่งสถานะและเวอร์ชันที่เห็น และไม่ส่งช่องที่ไม่ได้แสดง", () => {
    const order = { status: "READY", updatedAt: "2026-12-18T09:00:00.000Z" } as const
    const values = { reason: " เค้กล้ม ", stock: "DAMAGED" } as const
    const seen = { from: "READY", updatedAt: order.updatedAt }
    expect(toStatusBody(order, values, cancel)).toEqual({
      ...seen,
      to: "CANCELLED",
      reason: "เค้กล้ม",
      stock: "DAMAGED",
    })
    expect(toStatusBody(order, values, step())).toEqual({ ...seen, to: "CONFIRMED" })
  })
})

it("ส่งซ้ำแล้วพบว่าครั้งก่อนสำเร็จแต่คนอื่นเปลี่ยนต่อไปแล้ว ต้องบอกสถานะตอนนี้", () => {
  expect(getChangedText(1042, "READY", "READY")).toBe("เปลี่ยน #1042 เป็นพร้อมส่งหรือรับแล้ว")
  expect(getChangedText(1042, "CONFIRMED", "CONFIRMED")).toBe("เปลี่ยน #1042 เป็นยืนยันแล้ว")
  expect(getChangedText(1042, "CANCELLED", "CANCELLED")).toBe("ยกเลิก #1042 แล้ว")
  const text = getChangedText(1042, "READY", "IN_PRODUCTION")
  expect(text).toContain("พร้อมส่งหรือรับ")
  expect(text).toContain("ตอนนี้เป็นกำลังผลิต")
})
