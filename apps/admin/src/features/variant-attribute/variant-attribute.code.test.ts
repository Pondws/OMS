import { describe, expect, it } from "vitest"

import { suggestAttributeCode, suggestOptionCode } from "./variant-attribute.code"

describe("suggestAttributeCode", () => {
  it.each([
    ["Size", "SIZE"],
    [" Cake - size ", "CAKE_SIZE"],
    ["A".repeat(21), "A".repeat(20)],
    [`${"A".repeat(19)} B`, "A".repeat(19)],
    ["ขนาด", ""],
    ["ขนาด 2", ""],
    ["-", ""],
    ["", ""],
  ])("%j ได้ %j", (name, code) => {
    expect(suggestAttributeCode(name)).toBe(code)
  })
})

describe("suggestOptionCode", () => {
  it.each([
    ["2 lb", "2LB"],
    ["12", "12"],
    ["Extra large size", "EXTRALARGE"],
    ["2 ปอนด์", ""],
    ["1.5 LB", ""],
    [" ", ""],
  ])("%j ได้ %j", (name, code) => {
    expect(suggestOptionCode(name)).toBe(code)
  })
})
