import { describe, expect, it } from "vitest"

import { getNextSort, parseSort } from "./list-sort"

const KEYS = ["name", "total"] as const

describe("parseSort", () => {
  it("อ่านคอลัมน์และทิศจาก URL", () => {
    expect(parseSort(KEYS, { sortBy: "total", sortDir: "desc", page: 2 })).toEqual({
      sortBy: "total",
      sortDir: "desc",
    })
  })

  it.each([
    {},
    { sortBy: "id", sortDir: "asc" },
    { sortBy: "constructor", sortDir: "asc" },
    { sortBy: "name" },
    { sortBy: "name", sortDir: "up" },
    { sortDir: "asc" },
  ])("%o ใช้ลำดับเริ่มต้น", (query) => {
    expect(parseSort(KEYS, query)).toBeUndefined()
  })
})

describe("getNextSort", () => {
  it("กดคอลัมน์เดิมวนเป็น น้อยไปมาก มากไปน้อย ค่าเริ่มต้น", () => {
    const first = getNextSort<string>(undefined, "name")
    const second = getNextSort(first, "name")

    expect(first).toEqual({ sortBy: "name", sortDir: "asc" })
    expect(second).toEqual({ sortBy: "name", sortDir: "desc" })
    expect(getNextSort(second, "name")).toBeUndefined()
  })

  it("กดคอลัมน์อื่นเริ่มจากน้อยไปมากใหม่", () => {
    expect(getNextSort<string>({ sortBy: "name", sortDir: "desc" }, "total")).toEqual({
      sortBy: "total",
      sortDir: "asc",
    })
  })
})
