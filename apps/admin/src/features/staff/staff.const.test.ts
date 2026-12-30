import { expect, it } from "vitest"

import { ignoreUnknownFilters } from "./staff.const"

const values = { page: 2, limit: 10, search: "กนก", role: "KITCHEN", status: "INACTIVE" }

it("คงตัวกรองที่มีให้เลือก", () => {
  expect(ignoreUnknownFilters(values)).toEqual(values)
  expect(ignoreUnknownFilters({ ...values, role: "", status: "" })).toMatchObject({
    role: "",
    status: "",
  })
})

it("role หรือสถานะที่ไม่รู้จักใน URL ถือว่าไม่ได้กรอง ส่วนตัวกรองอื่นยังอยู่", () => {
  expect(ignoreUnknownFilters({ ...values, role: "OWNER" })).toEqual({ ...values, role: "" })
  expect(ignoreUnknownFilters({ ...values, status: "active" })).toEqual({ ...values, status: "" })
})
