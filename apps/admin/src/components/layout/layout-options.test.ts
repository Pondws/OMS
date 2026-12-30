import { describe, expect, it } from "vitest"

import { findActiveUrl } from "@/lib/find-active-url"

import { MENU_URLS, SIDEBAR_MENUS } from "./layout-options"

describe("เมนูหลัก", () => {
  it("คงเมนูย่อยแบบเดิม และมีเฉพาะหน้าที่เปิดได้จริง", () => {
    expect(SIDEBAR_MENUS.map((menu) => [menu.title, menu.items.map((i) => i.title)])).toEqual([
      ["สินค้า", ["สินค้า", "คุณลักษณะ", "แท็กสินค้า", "หมวดหมู่สินค้า"]],
      ["คลังสินค้า", ["สต็อกสินค้า", "ประวัติสต็อก"]],
    ])
  })

  it.each([
    ["/products", "/products"],
    ["/products/new", "/products"],
    ["/products/categories", "/products/categories"],
    ["/products/categories/abc", "/products/categories"],
    ["/products/tags", "/products/tags"],
    ["/products/attributes", "/products/attributes"],
    ["/inventory", "/inventory"],
    ["/inventory/movements", "/inventory/movements"],
  ])("%s เลือกเมนู %s", (pathname, expected) => {
    expect(findActiveUrl(MENU_URLS, pathname)).toBe(expected)
  })
})
