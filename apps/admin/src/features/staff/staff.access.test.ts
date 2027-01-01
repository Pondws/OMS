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
  production: "none",
  report: "none",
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

  it("บอกสิทธิ์งานผลิตด้วย", () => {
    expect(getAccessChanges(VIEWER, { ...VIEWER, production: "edit" }).gained).toEqual([
      "งานผลิต: จากไม่เห็น เป็นแก้ไข",
    ])
  })

  it("บอกสิทธิ์รายงานด้วย", () => {
    expect(getAccessChanges(VIEWER, { ...VIEWER, report: "manage" }).gained).toEqual([
      "รายงาน: จากไม่เห็น เป็นจัดการ",
    ])
  })

  it("สิทธิ์เท่ากันไม่มีรายการ", () => {
    expect(getAccessChanges(VIEWER, { ...VIEWER })).toEqual({ gained: [], lost: [] })
  })
})

describe("getLockReason", () => {
  it("แอดมินจัดการบัญชีคนอื่นได้", () => {
    expect(getLockReason({ isLastActiveAdmin: false }, true)).toBeUndefined()
  })

  it.each([
    ["ดูได้อย่างเดียว", false, false, "ดูอย่างเดียว"],
    ["แอดมินคนสุดท้าย", true, true, "คนสุดท้าย"],
  ])("%s ทำไม่ได้พร้อมเหตุผล", (_label, isLastActiveAdmin, canManage, reason) => {
    expect(getLockReason({ isLastActiveAdmin }, canManage)).toContain(reason)
  })
})
