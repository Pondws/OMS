import { describe, expect, it } from "vitest"

import { defineModule } from "./define-module"

describe("defineModule", () => {
  const { path, queryKey } = defineModule("แท็กสินค้า", "product-tag")

  it("path ชี้ไปหน้ารายการ สร้าง และแก้ไขของโมดูล", () => {
    expect(path.list).toBe("/product-tag")
    expect(path.create).toBe("/product-tag/create")
    expect(path.edit("abc")).toBe("/product-tag/edit/abc")
  })

  it("lists เป็นส่วนต้นของ key ทุกรายการ แต่ไม่รวม detail", () => {
    expect(queryKey.list({ page: 1 }).slice(0, 2)).toEqual(queryKey.lists)
    expect(queryKey.detail("abc").slice(0, 2)).not.toEqual(queryKey.lists)
  })
})
