import { describe, expect, it } from "vitest"

import { getNextSort, parseSort, toQueryParams, toSortQuery, type Sort } from "./list-sort"

const KEYS = ["name", "total", "status"] as const

const asc = (sortBy: string): Sort => ({ sortBy, sortDir: "asc" })
const desc = (sortBy: string): Sort => ({ sortBy, sortDir: "desc" })

describe("parseSort", () => {
  it("อ่านคอลัมน์และทิศจาก URL ตามลำดับ", () => {
    expect(parseSort(KEYS, { sortBy: "total", sortDir: "desc", page: 2 })).toEqual([desc("total")])
    expect(parseSort(KEYS, { sortBy: "status,name,total", sortDir: "desc,asc,desc" })).toEqual([
      desc("status"),
      asc("name"),
      desc("total"),
    ])
  })

  it.each([
    {},
    { sortBy: "id", sortDir: "asc" },
    { sortBy: "constructor", sortDir: "asc" },
    { sortBy: "name", sortDir: "up" },
    { sortBy: "", sortDir: "" },
    { sortDir: "asc" },
  ])("%o ใช้ลำดับเริ่มต้น", (query) => {
    expect(parseSort(KEYS, query)).toEqual([])
  })

  it.each([
    ["ไม่มีทิศ", { sortBy: "name,total" }, [asc("name"), asc("total")]],
    ["ทิศไม่ครบ", { sortBy: "name,total", sortDir: "desc" }, [desc("name"), asc("total")]],
    ["ทิศเกิน", { sortBy: "name", sortDir: "desc,asc" }, [desc("name")]],
    ["คอลัมน์ไม่รู้จัก", { sortBy: "id,total,", sortDir: "asc,desc,asc" }, [desc("total")]],
    [
      "คอลัมน์ซ้ำ",
      { sortBy: "name,total,name", sortDir: "asc,desc,desc" },
      [asc("name"), desc("total")],
    ],
  ])("URL ที่แก้เอง %s ยังได้ค่าที่ API รับ", (_name, query, expected) => {
    expect(parseSort(KEYS, query)).toEqual(expected)
  })
})

describe("toSortQuery", () => {
  it("อ่านกลับมาได้ค่าเดิม", () => {
    const sort = [desc("status"), asc("name")]
    expect(toSortQuery(sort)).toEqual({ sortBy: "status,name", sortDir: "desc,asc" })
    expect(parseSort(KEYS, toSortQuery(sort))).toEqual(sort)
  })

  it("ลำดับเริ่มต้นไม่ส่งอะไร", () => {
    expect(toSortQuery([])).toEqual({ sortBy: undefined, sortDir: undefined })
    expect(toQueryParams({ page: 1, sort: [] })).toEqual({ page: 1 })
  })
})

describe("getNextSort", () => {
  it("กดคอลัมน์เดิมวนเป็น น้อยไปมาก มากไปน้อย ค่าเริ่มต้น", () => {
    const first = getNextSort([], "name")
    const second = getNextSort(first, "name")

    expect(first).toEqual([asc("name")])
    expect(second).toEqual([desc("name")])
    expect(getNextSort(second, "name")).toEqual([])
  })

  it("กดคอลัมน์อื่นเริ่มจากน้อยไปมากใหม่", () => {
    expect(getNextSort([desc("name")], "total")).toEqual([asc("total")])
  })

  it.each(["name", "total", "status"])(
    "เรียงหลายคอลัมน์อยู่แล้วกด %s เหลือคอลัมน์นั้นอย่างเดียว เริ่มจากน้อยไปมาก",
    (key) => {
      expect(getNextSort([asc("name"), desc("total")], key)).toEqual([asc(key)])
    },
  )

  it("กดพร้อม Shift เพิ่มต่อท้าย กลับทิศในที่เดิม แล้วเอาออก", () => {
    const add = (current: Sort[], key: string) => getNextSort(current, key, true)

    const added = add(add([desc("status")], "name"), "total")
    expect(added).toEqual([desc("status"), asc("name"), asc("total")])

    const flipped = add(added, "name")
    expect(flipped).toEqual([desc("status"), desc("name"), asc("total")])
    expect(add(flipped, "name")).toEqual([desc("status"), asc("total")])
  })

  it("กดพร้อม Shift ตอนยังไม่ได้เรียง และเอาคอลัมน์สุดท้ายออกได้", () => {
    expect(getNextSort([], "name", true)).toEqual([asc("name")])
    expect(getNextSort([desc("name")], "name", true)).toEqual([])
  })
})
