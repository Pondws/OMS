import { expect, it } from "vitest"

import { getNoteRequest } from "./order-note-request"

it("ข้อความเดิมที่ยังไม่รู้ผลใช้ requestId เดิม", () => {
  const first = getNoteRequest(null, "ลูกค้าโทรมา")
  expect(getNoteRequest(first, "ลูกค้าโทรมา")).toBe(first)
})

it("ข้อความเปลี่ยนต้องได้ requestId ใหม่ ไม่งั้น API ปฏิเสธ", () => {
  const first = getNoteRequest(null, "ลูกค้าโทรมา")
  const second = getNoteRequest(first, "ลูกค้าโทรมาอีกครั้ง")
  expect(second.note).toBe("ลูกค้าโทรมาอีกครั้ง")
  expect(second.requestId).not.toBe(first.requestId)
})

it("หลังบันทึกสำเร็จ ข้อความเดียวกันเป็นคำขอใหม่", () => {
  const first = getNoteRequest(null, "ลูกค้าโทรมา")
  expect(getNoteRequest(null, "ลูกค้าโทรมา").requestId).not.toBe(first.requestId)
})
