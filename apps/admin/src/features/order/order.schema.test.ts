import { expect, it } from "vitest"

import { orderNoteSchema } from "./order.schema"

it("ตัดช่องว่างหัวท้าย และคงการขึ้นบรรทัด", () => {
  expect(orderNoteSchema.parse({ note: " ก\nข " })).toEqual({ note: "ก\nข" })
})

it.each([
  [" \n ", "กรุณากรอกบันทึก"],
  ["ก".repeat(1001), "ยาวได้ไม่เกิน 1,000 ตัวอักษร"],
])("%# ไม่ผ่าน", (note, message) => {
  const { error } = orderNoteSchema.safeParse({ note })
  expect(error?.issues.map((issue) => issue.message)).toEqual([message])
})
