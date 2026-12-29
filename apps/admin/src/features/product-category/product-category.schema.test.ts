import { describe, expect, it } from "vitest"

import { productCategoryFormSchema } from "./product-category.schema"

const values = {
  name: "ก",
  slug: "a",
  slugEdited: false,
  status: "ACTIVE",
  image: null,
  parent: null,
}
const parseName = (name: string) => productCategoryFormSchema.safeParse({ ...values, name })
const errorOf = (name: string) => parseName(name).error?.issues.map((issue) => issue.message)

describe("productCategoryFormSchema", () => {
  it.each(["", "   "])("ชื่อ %j ต้องเตือนให้กรอก", (name) => {
    expect(errorOf(name)).toEqual(["กรุณากรอกชื่อหมวดหมู่สินค้า"])
  })

  it("ชื่อยาวได้ไม่เกิน 100 ตัวตาม API", () => {
    expect(parseName("ก".repeat(100)).success).toBe(true)
    expect(errorOf("ก".repeat(101))).toEqual(["ชื่อยาวได้ไม่เกิน 100 ตัวอักษร"])
  })

  it("ตัดช่องว่างหัวท้ายของชื่อ", () => {
    expect(parseName(" ก ").data?.name).toBe("ก")
  })

  it("ต้องกรอก slug แม้ชื่อเป็นภาษาไทย", () => {
    const { error } = productCategoryFormSchema.safeParse({ ...values, name: "เค้ก", slug: "" })
    expect(error?.issues[0]).toMatchObject({ path: ["slug"], message: "กรุณากรอก slug" })
  })
})
