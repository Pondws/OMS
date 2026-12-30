import { describe, expect, it } from "vitest"

import { defineModule } from "./define-module"

describe("defineModule", () => {
  const { path, queryKey } = defineModule("แท็กสินค้า", {
    key: "product-tag",
    path: "/products/tags",
    feature: "product",
  })

  it("path ชี้ไปหน้ารายการ สร้าง และแก้ไขของโมดูล", () => {
    expect(path.list).toBe("/products/tags")
    expect(path.create).toBe("/products/tags/new")
    expect(path.edit("abc")).toBe("/products/tags/abc")
  })

  it("query key ใช้ key ของโมดูล ไม่ขึ้นกับ URL", () => {
    expect(queryKey.all).toEqual(["product-tag"])
    expect(queryKey.detail("abc")).toEqual(["product-tag", "detail", "abc"])
  })

  it("lists เป็นส่วนต้นของ key ทุกรายการ แต่ไม่รวม detail", () => {
    expect(queryKey.list({ page: 1 }).slice(0, 2)).toEqual(queryKey.lists)
    expect(queryKey.detail("abc").slice(0, 2)).not.toEqual(queryKey.lists)
  })
})
