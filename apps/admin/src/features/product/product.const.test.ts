import { expect, it } from "vitest"

import { ignoreUnknownStatus } from "./product.const"

const values = { page: 2, limit: 10, search: "ส้ม", categoryId: "c", status: "INACTIVE" }

it("คงสถานะที่มีให้เลือก", () => {
  expect(ignoreUnknownStatus(values)).toEqual(values)
  expect(ignoreUnknownStatus({ ...values, status: "" }).status).toBe("")
})

it("สถานะที่ไม่รู้จักใน URL ถือว่าไม่ได้กรอง ส่วนตัวกรองอื่นยังอยู่", () => {
  expect(ignoreUnknownStatus({ ...values, status: "abc" })).toEqual({ ...values, status: "" })
})
