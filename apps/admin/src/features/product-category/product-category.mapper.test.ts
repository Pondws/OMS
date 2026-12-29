import { describe, expect, it } from "vitest"

import { toFormValues, toPayload } from "./product-category.mapper"

const image = { path: "product-categories/a.webp", url: "https://x.test/a.webp" }
const category = {
  id: "category-1",
  name: "เค้ก",
  slug: "cakes",
  status: "ACTIVE" as const,
  image,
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
    })
  })

  it("เอารูปออกส่ง null ไม่ใช่ไม่ส่ง เพราะ API จะใช้รูปเดิม", () => {
    expect(toPayload({ ...toFormValues(category), image: null })).toHaveProperty("imagePath", null)
  })

  it("หมวดเดิมที่ยังไม่มี slug ได้ช่องว่าง ไม่เติมจากชื่อให้", () => {
    expect(toFormValues({ ...category, name: "Cake", slug: null }).slug).toBe("")
  })
})
