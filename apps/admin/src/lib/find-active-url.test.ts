import { describe, expect, it } from "vitest"

import { findActiveUrl } from "./find-active-url"

const urls = ["/products", "/products/categories", "/products/tags", "/inventory"]

describe("findActiveUrl", () => {
  it.each([
    ["/products", "/products"],
    ["/products/new", "/products"],
    ["/products/categories", "/products/categories"],
    ["/products/categories/new", "/products/categories"],
    ["/products/tags/abc", "/products/tags"],
    ["/inventory", "/inventory"],
  ])("%s เลือกเมนู %s", (pathname, expected) => {
    expect(findActiveUrl(urls, pathname)).toBe(expected)
  })

  it("ไม่นับ path ที่แค่ขึ้นต้นด้วยตัวอักษรเดียวกัน", () => {
    expect(findActiveUrl(urls, "/products-old")).toBeUndefined()
  })
})
