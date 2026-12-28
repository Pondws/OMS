import { describe, expect, it } from "vitest"

import { getInitial } from "./get-initial"

describe("getInitial", () => {
  it.each([
    ["สมชาย ใจดี", "ส"],
    ["เอกชัย", "อ"],
    ["แก้ว", "ก"],
    ["โชติ", "ช"],
    ["ใจดี", "จ"],
    ["ไพลิน", "พ"],
    ["  pond", "P"],
    ["(ร้าน) เค้ก", "ร"],
    ["7eleven", "7"],
    ["", ""],
    ["   ", ""],
    ["เ", ""],
    [undefined, ""],
  ])("%j ได้ %j", (name, expected) => {
    expect(getInitial(name)).toBe(expected)
  })
})
