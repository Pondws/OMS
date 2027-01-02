import { describe, expect, it } from "vitest"

import { getBreadcrumbs, getPageTitle } from "./breadcrumbs"

describe("getBreadcrumbs", () => {
  it.each([
    ["/dashboard", ["แดชบอร์ด"]],
    ["/products", ["สินค้า"]],
    ["/products/categories", ["หมวดหมู่สินค้า"]],
    ["/products/tags", ["แท็กสินค้า"]],
    ["/products/attributes", ["คุณลักษณะ"]],
    ["/products/sets", ["เซ็ตสินค้า"]],
    ["/products/sets/new", ["เซ็ตสินค้า", "สร้างเซ็ตสินค้า"]],
    ["/inventory", ["สต็อกสินค้า"]],
    ["/inventory/movements", ["สต็อกสินค้า", "ประวัติสต็อก"]],
    ["/staff", ["พนักงาน"]],
    ["/orders", ["ออเดอร์"]],
    ["/orders/abc", ["ออเดอร์", "รายละเอียดออเดอร์"]],
    ["/orders/new", ["ออเดอร์", "สร้างออเดอร์"]],
    ["/orders/abc/edit", ["ออเดอร์", "รายละเอียดออเดอร์", "แก้ไขออเดอร์"]],
    ["/production", ["งานผลิต"]],
    ["/production/abc", ["งานผลิต", "ใบงาน"]],
    ["/schedule", ["ตารางนัด"]],
    ["/payments", ["รายการเงิน"]],
    ["/reports/sales", ["รายงานยอดขาย"]],
    ["/reports/payments", ["รายงานการเงิน"]],
    ["/reports/products", ["รายงานสินค้าขายดี"]],
    ["/customers", ["ลูกค้า"]],
    ["/customers/abc", ["ลูกค้า", "ข้อมูลลูกค้า"]],
    ["/products/new", ["สินค้า", "สร้างสินค้า"]],
    ["/products/categories/new", ["หมวดหมู่สินค้า", "สร้างหมวดหมู่สินค้า"]],
    ["/products/tags/abc", ["แท็กสินค้า", "แก้ไขแท็กสินค้า"]],
    ["/products/attributes/abc", ["คุณลักษณะ", "แก้ไขคุณลักษณะ"]],
  ])("%s", (pathname, names) => {
    expect(getBreadcrumbs(pathname).map((crumb) => crumb.name)).toEqual(names)
  })

  it("ชั้นก่อนหน้ามีลิงก์ ส่วนหน้าปัจจุบันไม่มี", () => {
    expect(getBreadcrumbs("/products/categories/new")).toEqual([
      { name: "หมวดหมู่สินค้า", path: "/products/categories" },
      { name: "สร้างหมวดหมู่สินค้า" },
    ])
  })

  it("หน้าแก้ไขมีลิงก์กลับไปหน้ารายละเอียด", () => {
    expect(getBreadcrumbs("/orders/abc/edit")[1]).toEqual({
      name: "รายละเอียดออเดอร์",
      path: "/orders/abc",
    })
  })

  it("หน้าย่อยที่ไม่มีในเมนูมีลิงก์กลับไปหน้าหลัก", () => {
    expect(getBreadcrumbs("/inventory/movements")[0]).toEqual({
      name: "สต็อกสินค้า",
      path: "/inventory",
    })
  })

  it.each(["/", "/unknown", "/products-old", "/products/categories/abc/more", "/orders/abc/more"])(
    "%s ไม่มี breadcrumb",
    (pathname) => {
      expect(getBreadcrumbs(pathname)).toEqual([])
    },
  )
})

describe("getPageTitle", () => {
  it("ใช้ชื่อชั้นสุดท้าย", () => {
    expect(getPageTitle("/products/new")).toBe("สร้างสินค้า")
  })
})
