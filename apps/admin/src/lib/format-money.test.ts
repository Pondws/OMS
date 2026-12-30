import { expect, it } from "vitest"

import { formatBaht } from "./format-money"

it.each([
  ["0.00", "฿0"],
  ["1250.00", "฿1,250"],
  ["100.10", "฿100.10"],
])("%s แสดงเป็น %s", (amount, expected) => {
  expect(formatBaht(amount)).toBe(expected)
})
