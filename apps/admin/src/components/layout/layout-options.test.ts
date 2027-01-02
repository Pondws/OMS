import { describe, expect, it } from "vitest"

import type { Permissions } from "@/lib/permissions"

import { getActiveMenuUrl, getVisibleMenus, SIDEBAR_MENUS } from "./layout-options"

describe("เมนูหลัก", () => {
  it("คงเมนูย่อยแบบเดิม และมีเฉพาะหน้าที่เปิดได้จริง", () => {
    expect(SIDEBAR_MENUS.map((menu) => [menu.title, menu.items.map((i) => i.title)])).toEqual([
      ["แดชบอร์ด", ["แดชบอร์ด"]],
      ["ออเดอร์", ["ออเดอร์", "งานผลิต", "ตารางนัด", "รายการเงิน"]],
      ["ลูกค้า", ["ลูกค้า"]],
      ["สินค้า", ["สินค้า", "เซ็ตสินค้า", "คุณลักษณะ", "แท็กสินค้า", "หมวดหมู่สินค้า"]],
      ["คลังสินค้า", ["สต็อกสินค้า", "ประวัติสต็อก"]],
      ["รายงาน", ["รายงาน"]],
      ["พนักงาน", ["พนักงาน"]],
    ])
  })

  it.each([
    ["/dashboard", "/dashboard"],
    ["/products", "/products"],
    ["/products/new", "/products"],
    ["/products/categories", "/products/categories"],
    ["/products/categories/abc", "/products/categories"],
    ["/products/tags", "/products/tags"],
    ["/products/attributes", "/products/attributes"],
    ["/products/sets", "/products/sets"],
    ["/products/sets/abc", "/products/sets"],
    ["/inventory", "/inventory"],
    ["/inventory/movements", "/inventory/movements"],
    ["/orders/abc", "/orders"],
    ["/production/abc", "/production"],
    ["/schedule", "/schedule"],
    ["/payments", "/payments"],
    ["/customers/abc", "/customers"],
    ["/reports/sales", "/reports/sales"],
    ["/reports/payments", "/reports/sales"],
    ["/reports/products", "/reports/sales"],
    ["/staff", "/staff"],
  ])("%s เลือกเมนู %s", (pathname, expected) => {
    expect(getActiveMenuUrl(pathname)).toBe(expected)
  })
})

describe("getVisibleMenus", () => {
  const NONE: Permissions = {
    product: "none",
    inventory: "none",
    staff: "none",
    customer: "none",
    order: "none",
    payment: "none",
    production: "none",
    report: "none",
  }
  const titles = (permissions: Parameters<typeof getVisibleMenus>[0]) =>
    getVisibleMenus(permissions).map((menu) => menu.title)

  it("แสดงเมนูที่ดูได้ แม้แก้ไขไม่ได้", () => {
    expect(titles({ ...NONE, product: "view", inventory: "view" })).toEqual(["สินค้า", "คลังสินค้า"])
  })

  it("แสดงเมนูพนักงานเมื่อดูได้", () => {
    expect(titles({ ...NONE, staff: "view" })).toEqual(["พนักงาน"])
  })

  it("ครัวไม่เห็นเมนูแดชบอร์ด ออเดอร์ และลูกค้า ส่วนพนักงานเห็น", () => {
    const kitchen: Permissions = { ...NONE, product: "view", inventory: "edit" }
    expect(titles(kitchen)).not.toContain("ลูกค้า")
    expect(titles(kitchen)).not.toContain("ออเดอร์")
    expect(titles(kitchen)).not.toContain("แดชบอร์ด")
    expect(titles({ ...kitchen, customer: "edit" })).toContain("ลูกค้า")
    expect(titles({ ...kitchen, order: "edit" })).toContain("ออเดอร์")
  })

  it("รายการเงินขึ้นกับสิทธิ์การเงิน ไม่ใช่สิทธิ์ออเดอร์", () => {
    const items = (permissions: Permissions) =>
      getVisibleMenus(permissions).flatMap((menu) => menu.items.map(({ title }) => title))
    expect(items({ ...NONE, order: "view" })).toEqual(["แดชบอร์ด", "ออเดอร์", "ตารางนัด"])
    expect(items({ ...NONE, order: "view", payment: "view" })).toEqual([
      "แดชบอร์ด",
      "ออเดอร์",
      "ตารางนัด",
      "รายการเงิน",
    ])
  })

  it("ครัวเห็นงานผลิตโดยไม่เห็นหน้าออเดอร์และรายการเงิน", () => {
    const menus = getVisibleMenus({ ...NONE, production: "edit" })
    expect(menus.flatMap((menu) => menu.items.map(({ title }) => title))).toEqual(["งานผลิต"])
  })

  it("รายงานขึ้นกับสิทธิ์รายงาน ไม่ใช่สิทธิ์ออเดอร์หรือการเงิน", () => {
    expect(titles({ ...NONE, order: "edit", payment: "edit" })).not.toContain("รายงาน")
    expect(titles({ ...NONE, report: "view" })).toEqual(["รายงาน"])
  })

  it("ซ่อนทั้งกลุ่มเมื่อไม่เหลือเมนู", () => {
    expect(titles({ ...NONE, inventory: "edit" })).toEqual(["คลังสินค้า"])
  })

  it("ยังไม่รู้สิทธิ์ไม่แสดงเมนู", () => {
    expect(titles(undefined)).toEqual([])
  })
})
