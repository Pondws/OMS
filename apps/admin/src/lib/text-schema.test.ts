import { describe, expect, it } from "vitest"

import { multilineTextSchema, requiredTextSchema } from "./text-schema"

const errorsOf = (value: string) =>
  requiredTextSchema("กรุณากรอกชื่อ")
    .safeParse(value)
    .error?.issues.map((issue) => issue.message)

describe("requiredTextSchema", () => {
  it.each(["", "   ", "\u200b", "\u2800"])("%j ถือว่ายังไม่กรอก", (value) => {
    expect(errorsOf(value)).toEqual(["กรุณากรอกชื่อ"])
  })

  it.each(["ก\u0000ข", "ก\nข"])("ไม่รับอักขระควบคุม %j", (value) => {
    expect(errorsOf(value)).toEqual(["มีอักขระที่ใช้ไม่ได้"])
  })

  it("ปรับเป็น NFC ตัดช่องว่างหัวท้าย และรับอีโมจิ", () => {
    expect(requiredTextSchema("").parse(" Cafe\u0301 👩‍🍳 ")).toBe("Caf\u00e9 👩‍🍳")
  })
})

describe("multilineTextSchema", () => {
  it("ว่างหรือขึ้นบรรทัดใหม่ได้ แต่ไม่รับ NUL", () => {
    expect(multilineTextSchema().safeParse("").success).toBe(true)
    expect(multilineTextSchema().safeParse("ก\nข").success).toBe(true)
    expect(multilineTextSchema().safeParse("\u0000").success).toBe(false)
  })
})
