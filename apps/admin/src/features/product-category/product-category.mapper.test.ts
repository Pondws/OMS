import { describe, expect, it } from "vitest"

import { toCategoryOption, toFormValues, toPayload } from "./product-category.mapper"

const image = { path: "product-categories/a.webp", url: "https://x.test/a.webp" }
const category = {
  id: "category-1",
  name: "เค้ก",
  slug: "cakes",
  status: "ACTIVE" as const,
  image,
  parent: null,
  childCount: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
}

describe("product-category.mapper", () => {
  it("ส่งเฉพาะ field ที่ API รับ และส่ง path ของรูป", () => {
    expect(toPayload(toFormValues(category))).toEqual({
      name: "เค้ก",
      slug: "cakes",
      status: "ACTIVE",
      imagePath: image.path,
      parentId: null,
      updatedAt: category.updatedAt,
    })
  })

  it("ตอนสร้างไม่มี updatedAt ให้ส่ง เพราะ API ไม่รับ", () => {
    const values = { ...toFormValues(category), updatedAt: undefined }
    expect(toPayload(values)).not.toHaveProperty("updatedAt")
  })

  it("หมวดย่อยส่ง id ของหมวดหลัก เอาออกส่ง null ไม่ใช่ไม่ส่ง เพราะ API จะอยู่หมวดเดิม", () => {
    const values = toFormValues({ ...category, parent: { id: "main", name: "หลัก" } })
    expect(values.parent).toEqual({ value: "main", label: "หลัก" })
    expect(toPayload(values).parentId).toBe("main")
    expect(toPayload({ ...values, parent: null })).toHaveProperty("parentId", null)
  })

  it("หมวดหลักที่ปิดอยู่เลือกได้ แต่บอกว่าปิดใช้งาน", () => {
    const option = { value: "main", label: "หลัก" }
    expect(toCategoryOption({ ...option, status: "INACTIVE" }).description).toBe("ปิดใช้งาน")
    expect(toCategoryOption({ ...option, status: "ACTIVE" }).description).toBeUndefined()
  })

  it("เอารูปออกส่ง null ไม่ใช่ไม่ส่ง เพราะ API จะใช้รูปเดิม", () => {
    expect(toPayload({ ...toFormValues(category), image: null })).toHaveProperty("imagePath", null)
  })

  it("หมวดเดิมที่ยังไม่มี slug ได้ช่องว่าง ไม่เติมจากชื่อให้", () => {
    expect(toFormValues({ ...category, name: "Cake", slug: null }).slug).toBe("")
  })
})
