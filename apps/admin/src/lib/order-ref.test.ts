import { expect, it } from "vitest"

import { formatOrderNumber, getOrderPath } from "./order-ref"

it("เลขที่และ path ของออเดอร์", () => {
  expect(formatOrderNumber(1042)).toBe("#1042")
  expect(getOrderPath("abc")).toBe("/orders/abc")
})
