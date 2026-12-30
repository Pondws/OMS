import { describe, expect, it } from "vitest"

import { slugify, slugSchema } from "./slug"

describe("slugify", () => {
  it("เหลือเฉพาะ a-z, 0-9 และ -", () => {
    expect(slugify("  Orange  Cake -- 2 Pound! ")).toBe("orange-cake-2-pound")
    expect(slugify("เค้กส้ม")).toBe("")
  })

  it("ชื่อที่เหลือแค่ตัวเลขได้ค่าว่าง แต่ถ้ามีคำอังกฤษให้เก็บตัวเลขไว้", () => {
    expect(slugify("เค้ก 2 ปอนด์")).toBe("")
    expect(slugify("เค้ก Brownie 2 ปอนด์")).toBe("brownie-2")
  })
})

describe("slugSchema", () => {
  const errorOf = (slug: string) => slugSchema.safeParse(slug).error?.issues[0].message

  it("รูปแบบและความยาวตรงกับ API", () => {
    expect(errorOf("a".repeat(120))).toBeUndefined()
    expect(errorOf("")).toBe("กรุณากรอก slug")
    expect(errorOf("a".repeat(121))).toBe("slug ยาวได้ไม่เกิน 120 ตัวอักษร")
  })

  it.each(["เค้ก", "Cake", "fruit--cake", "cake-"])("ไม่รับ %j", (slug) => {
    expect(errorOf(slug)).toBe("ใช้ได้เฉพาะ a-z, 0-9 และ - เท่านั้น")
  })
})
