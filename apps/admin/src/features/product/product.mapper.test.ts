import { describe, expect, it } from "vitest"

import { slugify, toPayload } from "./product.mapper"
import type { ProductFormValues } from "./product.schema"

const image = (name: string) => ({ path: `products/${name}.webp`, url: `https://x.test/${name}` })

const values: ProductFormValues = {
  name: "เค้กส้ม",
  slug: "orange-cake",
  description: "",
  status: "ACTIVE",
  category: { label: "เค้ก", value: "category-1" },
  tags: [{ label: "ขายดี", value: "tag-1" }],
  images: [image("a"), image("b")],
  attributes: [
    {
      attributeId: "size",
      name: "ขนาด",
      options: [
        { id: "s", name: "S", colorHex: null },
        { id: "m", name: "M", colorHex: null },
      ],
      selectedOptionIds: ["s"],
      showImage: true,
    },
  ],
  imageGroups: [
    { optionIds: ["s"], images: [image("s")] },
    { optionIds: ["m"], images: [] },
  ],
  skus: [
    {
      optionIds: ["s"],
      sku: "S",
      price: "100",
      compareAtPrice: "",
      stock: 4,
      weightGrams: null,
      status: "ACTIVE",
    },
  ],
}

describe("toPayload", () => {
  it("แปลงค่าในฟอร์มเป็น body ของ API", () => {
    expect(toPayload(values)).toEqual({
      name: "เค้กส้ม",
      slug: "orange-cake",
      description: null,
      status: "ACTIVE",
      categoryId: "category-1",
      tagIds: ["tag-1"],
      images: [
        { path: "products/a.webp", alt: null, sortOrder: 0 },
        { path: "products/b.webp", alt: null, sortOrder: 1 },
      ],
      attributes: [{ attributeId: "size", showImage: true, optionIds: ["s"] }],
      // กลุ่มที่ไม่มีรูปต้องไม่ถูกส่ง
      imageGroups: [
        { optionIds: ["s"], images: [{ path: "products/s.webp", alt: null, sortOrder: 0 }] },
      ],
      skus: [
        {
          optionIds: ["s"],
          sku: "S",
          price: "100",
          compareAtPrice: null,
          initialStock: 4,
          weightGrams: null,
          status: "ACTIVE",
        },
      ],
    })
  })
})

describe("slugify", () => {
  it("เหลือเฉพาะ a-z, 0-9 และ -", () => {
    expect(slugify("  Orange  Cake -- 2 Pound! ")).toBe("orange-cake-2-pound")
    expect(slugify("เค้กส้ม")).toBe("")
  })
})
