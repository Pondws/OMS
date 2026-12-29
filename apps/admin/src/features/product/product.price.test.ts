import { expect, it } from "vitest"

import { formatPriceRange } from "./product.price"

it.each([
  ["690.00", "1040.00", "฿690–1,040"],
  ["690.00", "690.00", "฿690"],
  ["690.50", "1040.00", "฿690.50–1,040"],
  ["9999999999.99", "9999999999.99", "฿9,999,999,999.99"],
  [null, null, "–"],
])("ราคา %s ถึง %s แสดงเป็น %s", (min, max, expected) => {
  expect(formatPriceRange(min, max)).toBe(expected)
})
