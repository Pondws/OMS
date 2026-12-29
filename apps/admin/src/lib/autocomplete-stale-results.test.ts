import { expect, it } from "vitest"

import { hasStaleResults } from "./autocomplete-stale-results"

it.each([
  ["เพิ่งพิมพ์ ยังไม่เริ่มค้นหา", { search: "ว่าง", debouncedSearch: "", isPrevious: false }, true],
  ["กำลังค้นหาคำใหม่", { search: "ว่าง", debouncedSearch: "ว่าง", isPrevious: true }, true],
  ["ได้ผลของคำที่พิมพ์แล้ว", { search: "ว่าง", debouncedSearch: "ว่าง", isPrevious: false }, false],
  ["เปิดรายการโดยไม่พิมพ์", { search: "", debouncedSearch: "", isPrevious: false }, false],
])("%s", (_name, state, expected) => {
  expect(hasStaleResults(state)).toBe(expected)
})
