import { describe, expect, it } from "vitest"

import { getEmptyText, parseScheduleParams, toScheduleQuery } from "./schedule.filters"

const TODAY = "2027-01-01"

it.each([
  [{}, TODAY],
  [{ day: "2027-01-05" }, "2027-01-05"],
  [{ day: "2027-02-30" }, TODAY],
  [{ day: "1999-12-31" }, TODAY],
])("URL %o ได้วัน %s", (query, day) => {
  expect(parseScheduleParams(query, TODAY)).toEqual({ day })
})

describe("toScheduleQuery", () => {
  it("วันนี้ไม่ใส่ใน URL หน้าที่เปิดข้ามคืนจึงเปลี่ยนเป็นวันใหม่เอง", () => {
    const query = toScheduleQuery({ day: TODAY }, TODAY)
    expect(query).toEqual({ day: undefined })
    expect(parseScheduleParams(query, "2027-01-02").day).toBe("2027-01-02")
  })

  it("ค่าที่เก็บใน URL อ่านกลับได้ค่าเดิม", () => {
    const params = { day: "2027-01-05" }
    expect(parseScheduleParams(toScheduleQuery(params, TODAY), TODAY)).toEqual(params)
  })
})

it("วันที่ไม่มีนัดพาไปดูวันถัดไป", () => {
  expect(getEmptyText({ day: TODAY }, TODAY)).toEqual({
    title: "วันนี้ไม่มีนัด",
    action: { label: "ดูวันถัดไป", params: { day: "2027-01-02" } },
  })
  expect(getEmptyText({ day: "2027-01-05" }, TODAY).title).toBe("วันที่เลือกไม่มีนัด")
})
