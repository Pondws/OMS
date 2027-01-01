import { describe, expect, it } from "vitest"

import { getEmptyText, parseProductionParams, toProductionQuery } from "./production.filters"

describe("parseProductionParams", () => {
  it.each([
    [{}, { view: "today", customOnly: false }],
    [
      { view: "week", customOnly: "true" },
      { view: "week", customOnly: true },
    ],
    [
      { view: "year", customOnly: "yes" },
      { view: "today", customOnly: false },
    ],
  ])("%o ได้ %o", (query, expected) => {
    expect(parseProductionParams(query)).toEqual(expected)
  })

  it("ค่าที่เก็บใน URL อ่านกลับได้ค่าเดิม", () => {
    for (const view of ["today", "week", "all"] as const) {
      for (const customOnly of [true, false]) {
        const params = { view, customOnly }
        expect(parseProductionParams(toProductionQuery(params))).toEqual(params)
      }
    }
  })
})

describe("getEmptyText", () => {
  it("วันนี้ไม่มีงาน พาไปดู 7 วัน", () => {
    expect(getEmptyText({ view: "today", customOnly: false })).toEqual({
      title: "วันนี้ไม่มีงานผลิต",
      action: { label: "ดู 7 วัน", params: { view: "week", customOnly: false } },
    })
  })

  it("กรองเค้กสั่งทำอยู่ ไม่บอกว่าไม่มีงาน และพาไปดูงานทุกแบบของช่วงเดิม", () => {
    const { title, action } = getEmptyText({ view: "today", customOnly: true })
    expect(title).toBe("วันนี้ไม่มีเค้กสั่งทำ")
    expect(action?.params).toEqual({ view: "today", customOnly: false })
  })

  it("ดูทั้งหมดอยู่แล้ว ไม่มีที่ให้ไปต่อ", () => {
    expect(getEmptyText({ view: "all", customOnly: false }).action).toBeUndefined()
  })
})
