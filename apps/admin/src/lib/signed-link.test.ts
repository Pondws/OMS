import { expect, it } from "vitest"

import {
  canReuseLinks,
  isImageLinkOld,
  markImageFailed,
  reuseLinks,
  SIGNED_LINK_REFETCH_MS,
} from "./signed-link"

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

it("เลิกใช้ลิงก์เดิมเมื่อถึงรอบโหลดใหม่ ซึ่งยังไม่นับว่าหมดอายุ", () => {
  expect(canReuseLinks(0, SIGNED_LINK_REFETCH_MS - 1)).toBe(true)
  expect(canReuseLinks(0, SIGNED_LINK_REFETCH_MS)).toBe(false)
  expect(isImageLinkOld(0, SIGNED_LINK_REFETCH_MS)).toBe(false)
})

const links = (name: string) => ({ url: name, smallUrl: `${name}-sm` })

it("ใช้ลิงก์เดิม แต่ข้อมูลอื่นเป็นของใหม่", () => {
  expect(reuseLinks(links("old"), { ...links("new"), path: "a" })).toEqual({
    ...links("old"),
    path: "a",
  })
  expect(reuseLinks({ url: "old", smallUrl: null }, links("new"))).toEqual(links("new"))
  expect(reuseLinks(null, links("new"))).toEqual(links("new"))
})

it.each(["broken-1", "broken-2-sm"])("รูปที่เปิดไม่ได้ (%s) ได้ลิงก์ใหม่ในรอบถัดไป", (failed) => {
  const old = links(failed.replace("-sm", ""))
  expect(reuseLinks(old, links("new"))).toEqual(old)
  markImageFailed(failed)
  expect(reuseLinks(old, links("new"))).toEqual(links("new"))
})
