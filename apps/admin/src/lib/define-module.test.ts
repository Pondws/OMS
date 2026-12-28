import { describe, expect, it } from "vitest"

import { defineModule } from "./define-module"

describe("defineModule", () => {
  const { path } = defineModule("แท็กสินค้า", "product-tag")

  it("path ชี้ไปหน้ารายการ สร้าง และแก้ไขของโมดูล", () => {
    expect(path.list).toBe("/product-tag")
    expect(path.create).toBe("/product-tag/create")
    expect(path.edit("abc")).toBe("/product-tag/edit/abc")
  })
})
