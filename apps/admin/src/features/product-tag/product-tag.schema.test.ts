import { describe, expect, it } from "vitest"

import { productTagFormSchema } from "./product-tag.schema"

const parseName = (name: string) => productTagFormSchema.safeParse({ name, status: "ACTIVE" })
const errorOf = (name: string) => parseName(name).error?.issues.map((issue) => issue.message)

describe("productTagFormSchema", () => {
  it.each(["", "   "])("ชื่อ %j ต้องเตือนให้กรอก", (name) => {
    expect(errorOf(name)).toEqual(["กรุณากรอกชื่อแท็กสินค้า"])
  })

  it("ชื่อยาวได้ไม่เกิน 100 ตัวตาม API", () => {
    expect(parseName("ก".repeat(100)).success).toBe(true)
    expect(errorOf("ก".repeat(101))).toEqual(["ชื่อยาวได้ไม่เกิน 100 ตัวอักษร"])
  })

  it("ตัดช่องว่างหัวท้ายของชื่อ", () => {
    expect(parseName(" ก ").data?.name).toBe("ก")
  })
})
