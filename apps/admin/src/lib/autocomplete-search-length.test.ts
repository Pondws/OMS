import { expect, it } from "vitest"

import { isSearchTooShort } from "./autocomplete-search-length"

it.each([
  ["ยังไม่พิมพ์", "", 2, true],
  ["ช่องว่างไม่นับ", " ก ", 2, true],
  ["พิมพ์ครบแล้ว", "กข", 2, false],
  ["ไม่ได้กำหนดขั้นต่ำ เปิดดูได้เลย", "", 0, false],
])("%s", (_name, search, minLength, expected) => {
  expect(isSearchTooShort(search, minLength)).toBe(expected)
})
