import { describe, expect, it } from "vitest"

import type { Permissions } from "@/lib/permissions"

import { getAccessChanges, getLockReason } from "./staff.access"

const VIEWER: Permissions = {
  product: "view",
  inventory: "view",
  staff: "none",
  customer: "none",
  order: "none",
  payment: "none",
}

describe("getAccessChanges", () => {
  it("แยกสิทธิ์ที่ได้และเสีย โดยไม่พูดถึงที่เท่าเดิม", () => {
    const next: Permissions = { ...VIEWER, product: "none", inventory: "manage" }

    expect(getAccessChanges(VIEWER, next)).toEqual({
      gained: ["สต็อก: จากดู เป็นจัดการ"],
      lost: ["สินค้า: จากดู เป็นไม่เห็น"],
    })
  })

  it("จากไม่เห็นเป็นระดับใดก็ได้คือได้เพิ่ม", () => {
    expect(getAccessChanges(VIEWER, { ...VIEWER, staff: "view" })).toEqual({
      gained: ["พนักงาน: จากไม่เห็น เป็นดู"],
      lost: [],
    })
  })

  it("บอกสิทธิ์ลูกค้า ออเดอร์ และการเงินด้วย", () => {
    const next: Permissions = { ...VIEWER, customer: "edit", order: "edit", payment: "edit" }

    expect(getAccessChanges(VIEWER, next).gained).toEqual([
      "ลูกค้า: จากไม่เห็น เป็นแก้ไข",
      "ออเดอร์: จากไม่เห็น เป็นแก้ไข",
      "การเงิน: จากไม่เห็น เป็นแก้ไข",
    ])
  })

  it("สิทธิ์เท่ากันไม่มีรายการ", () => {
    expect(getAccessChanges(VIEWER, { ...VIEWER })).toEqual({ gained: [], lost: [] })
  })
})

describe("getLockReason", () => {
  const row = { id: "a", isLastActiveAdmin: false }

  it("แอดมินจัดการบัญชีคนอื่นได้", () => {
    expect(getLockReason(row, { id: "b", canManage: true })).toBeUndefined()
  })

  it.each([
    ["ดูได้อย่างเดียว", row, { id: "b", canManage: false }, "ดูอย่างเดียว"],
    ["บัญชีของตัวเอง", row, { id: "a", canManage: true }, "ของตัวเอง"],
    ["แอดมินคนสุดท้าย", { id: "a", isLastActiveAdmin: true }, { id: "b", canManage: true }, "คนสุดท้าย"],
    [
      "ตัวเองที่เป็นแอดมินคนสุดท้าย",
      { id: "a", isLastActiveAdmin: true },
      { id: "a", canManage: true },
      "คนสุดท้าย",
    ],
  ])("%s ทำไม่ได้พร้อมเหตุผล", (_label, target, viewer, reason) => {
    expect(getLockReason(target, viewer)).toContain(reason)
  })
})
