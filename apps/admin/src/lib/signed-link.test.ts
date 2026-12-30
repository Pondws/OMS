import { expect, it } from "vitest"

import { isImageLinkOld, SIGNED_LINK_REFETCH_MS } from "./signed-link"

const LINK_LIFETIME = 10 * 60_000

it("รูปเสียทั้งที่ลิงก์ยังใหม่ ไม่ถือว่าหมดอายุ จึงไม่โหลดวน", () => {
  const loadedAt = 1_000_000
  expect(isImageLinkOld(loadedAt, loadedAt + 1_000)).toBe(false)
  // คำตอบใช้เวลาเดินทางได้ถึง 15 วินาที ลิงก์จึงหมดอายุก่อนครบ 10 นาทีนับจากที่ได้รับ
  expect(isImageLinkOld(loadedAt, loadedAt + LINK_LIFETIME - 15_000)).toBe(true)
})

it("โหลดใหม่ก่อนลิงก์หมดอายุ", () => {
  expect(SIGNED_LINK_REFETCH_MS).toBeLessThan(LINK_LIFETIME)
})
