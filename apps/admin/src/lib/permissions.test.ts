import { describe, expect, it } from "vitest"

import { getPageAccess, hasPermission, type Permissions } from "./permissions"

const STAFF: Permissions = {
  product: "view",
  inventory: "view",
  staff: "none",
  customer: "edit",
  order: "edit",
  payment: "edit",
  production: "view",
  report: "none",
}
const KITCHEN: Permissions = {
  product: "view",
  inventory: "edit",
  staff: "none",
  customer: "none",
  order: "none",
  payment: "none",
  production: "edit",
  report: "none",
}

describe("hasPermission", () => {
  it("แต่ละระดับรวมระดับก่อนหน้า", () => {
    const levels = ["view", "edit", "manage"] as const
    const allowed = (level: Permissions["product"]) =>
      levels.filter((required) => hasPermission({ ...STAFF, product: level }, "product", required))

    expect(allowed("none")).toEqual([])
    expect(allowed("view")).toEqual(["view"])
    expect(allowed("edit")).toEqual(["view", "edit"])
    expect(allowed("manage")).toEqual(["view", "edit", "manage"])
  })

  it("แยกตาม feature", () => {
    expect(hasPermission(KITCHEN, "inventory", "edit")).toBe(true)
    expect(hasPermission(KITCHEN, "product", "edit")).toBe(false)
    expect(hasPermission(STAFF, "order", "edit")).toBe(true)
    expect(hasPermission(KITCHEN, "order", "view")).toBe(false)
    expect(hasPermission(KITCHEN, "production", "edit")).toBe(true)
  })

  it("ยังไม่รู้สิทธิ์ถือว่าไม่มีสิทธิ์", () => {
    expect(hasPermission(undefined, "product", "view")).toBe(false)
  })
})

describe("getPageAccess", () => {
  it.each([
    ["/products", "product", "view"],
    ["/products/abc", "product", "view"],
    ["/products/new", "product", "edit"],
    ["/products/categories/new", "product", "edit"],
    ["/products/tags/new", "product", "edit"],
    ["/products/attributes/new", "product", "edit"],
    ["/products/attributes/abc", "product", "view"],
    ["/products/sets/new", "product", "edit"],
    ["/products/sets/abc", "product", "view"],
    ["/inventory", "inventory", "view"],
    ["/inventory/movements", "inventory", "view"],
    ["/staff", "staff", "view"],
    ["/orders", "order", "view"],
    ["/orders/abc", "order", "view"],
    ["/production", "production", "view"],
    ["/production/abc", "production", "view"],
    ["/payments", "payment", "view"],
    ["/reports/sales", "report", "view"],
    ["/reports/payments", "report", "view"],
    ["/reports/products", "report", "view"],
    ["/customers", "customer", "view"],
    ["/customers/abc", "customer", "view"],
  ])("%s ต้องมีสิทธิ์ %s ระดับ %s", (pathname, feature, level) => {
    expect(getPageAccess(pathname)).toMatchObject({ feature, level })
  })

  it("หน้าที่ไม่ใช่ของโมดูลไหนไม่กำหนดสิทธิ์", () => {
    expect(getPageAccess("/unknown")).toBeUndefined()
  })
})
