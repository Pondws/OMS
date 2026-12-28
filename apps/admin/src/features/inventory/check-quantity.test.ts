import { describe, expect, it } from "vitest"

import { checkQuantity } from "./check-quantity"

describe("checkQuantity", () => {
  it.each([
    ["RESTOCK", "1", 999_999, 1],
    ["RESTOCK", "1", 1_000_000, null],
    ["RESTOCK", "0", 10, null],
    ["DAMAGED", "1", 1_000_002, -1],
    ["DAMAGED", "11", 10, null],
    ["COUNT", "7", 10, -3],
    ["COUNT", "10", 10, null],
    ["COUNT", "1000001", 10, null],
  ] as const)("%s %s จากสต็อก %i ได้ %s", (type, text, stock, delta) => {
    expect(checkQuantity(type, text, stock).delta).toBe(delta)
  })
})
