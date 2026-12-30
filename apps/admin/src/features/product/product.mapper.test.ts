import { describe, expect, it } from "vitest"

import { toFormValues, toPayload } from "./product.mapper"
import { productSchema, type ProductFormValues } from "./product.schema"
import type { ProductType } from "./product.types"

const image = (name: string) => ({ path: `products/${name}.webp`, url: `https://x.test/${name}` })

const values: ProductFormValues = {
  name: "เค้กส้ม",
  slug: "orange-cake",
  slugEdited: false,
  skuPrefix: "CK",
  description: "",
  status: "ACTIVE",
  category: { label: "เค้ก", value: "category-1" },
  tags: [{ label: "ขายดี", value: "tag-1" }],
  images: [image("a"), image("b")],
  attributes: [
    {
      attributeId: "size",
      name: "ขนาด",
      status: "ACTIVE",
      options: [
        { id: "s", name: "S", code: "S", colorHex: null },
        { id: "m", name: "M", code: null, colorHex: null },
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
      skuEdited: true,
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
      skuPrefix: "CK",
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

const savedImage = (name: string, sortOrder: number, alt: string | null = null) => ({
  id: name,
  path: `products/${name}.webp`,
  url: `https://x.test/${name}`,
  alt,
  sortOrder,
})
const savedSku = (id: string, optionIds: string[]) => ({
  id,
  sku: id.toUpperCase(),
  price: "690",
  compareAtPrice: null,
  stock: 4,
  weightGrams: null,
  status: "ACTIVE" as const,
  optionIds,
})
const option = (id: string) => ({ id, name: id, code: null, colorHex: null })
const imagePayload = (name: string, sortOrder: number, alt: string | null = null) => ({
  path: `products/${name}.webp`,
  alt,
  sortOrder,
})

const simple: ProductType.ProductDetail = {
  id: "product-1",
  name: "เค้กส้ม",
  slug: "orange-cake",
  skuPrefix: null,
  description: null,
  status: "INACTIVE",
  updatedAt: "2026-01-02T00:00:00.123Z",
  category: { id: "category-1", name: "เค้ก" },
  tags: [{ id: "tag-1", name: "ขายดี" }],
  attributes: [],
  images: [savedImage("a", 0, "เค้กด้านหน้า"), savedImage("b", 1)],
  imageGroups: [],
  skus: [{ ...savedSku("only", []), compareAtPrice: "790.5", weightGrams: 900 }],
}

const withOptions: ProductType.ProductDetail = {
  ...simple,
  attributes: [
    {
      attributeId: "size",
      name: "ขนาด",
      status: "INACTIVE",
      showImage: false,
      options: [option("s"), option("m"), option("l")],
    },
    {
      attributeId: "color",
      name: "สี",
      status: "ACTIVE",
      showImage: true,
      options: [option("red"), option("blue")],
    },
  ],
  // API ไม่รับประกันลำดับของกลุ่มและของตัวเลือกใน SKU
  imageGroups: [{ id: "g", optionIds: ["blue"], images: [savedImage("blue", 0, "สีฟ้า")] }],
  skus: [
    savedSku("m-red", ["red", "m"]),
    { ...savedSku("m-blue", ["m", "blue"]), status: "INACTIVE" },
    savedSku("s-red", ["s", "red"]),
    savedSku("s-blue", ["blue", "s"]),
  ],
}

describe("toFormValues", () => {
  // ผ่าน schema ด้วย เพราะค่าที่ schema ไม่รู้จักจะหายก่อนส่งไป API
  const roundTrip = (product: ProductType.ProductDetail) =>
    toPayload(productSchema.parse(toFormValues(product)))

  it("สินค้าไม่มีตัวเลือก: โหลดแล้วบันทึกได้ค่าเดิม และไม่ส่งสต็อกของ SKU เดิม", () => {
    const payload = roundTrip({ ...simple, status: "ACTIVE" })
    expect(payload).toEqual({
      name: "เค้กส้ม",
      slug: "orange-cake",
      skuPrefix: null,
      description: null,
      status: "ACTIVE",
      updatedAt: simple.updatedAt,
      categoryId: "category-1",
      tagIds: ["tag-1"],
      attributes: [],
      images: [imagePayload("a", 0, "เค้กด้านหน้า"), imagePayload("b", 1)],
      imageGroups: [],
      skus: [
        {
          optionIds: [],
          sku: "ONLY",
          price: "690",
          compareAtPrice: "790.5",
          weightGrams: 900,
          status: "ACTIVE",
        },
      ],
    })
    expect(JSON.stringify(payload)).not.toContain("initialStock")
  })

  it("สินค้ามีตัวเลือก: คุณลักษณะและกลุ่มรูปเหมือนเดิม SKU เรียงตามลำดับตัวเลือก", () => {
    const payload = roundTrip(withOptions)
    expect(payload.status).toBe("INACTIVE")
    expect(payload.attributes).toEqual([
      { attributeId: "size", showImage: false, optionIds: ["s", "m"] },
      { attributeId: "color", showImage: true, optionIds: ["red", "blue"] },
    ])
    expect(payload.imageGroups).toEqual([
      { optionIds: ["blue"], images: [imagePayload("blue", 0, "สีฟ้า")] },
    ])
    expect(payload.skus.map((s) => [s.sku, s.optionIds, s.status])).toEqual([
      ["S-RED", ["s", "red"], "ACTIVE"],
      ["S-BLUE", ["s", "blue"], "ACTIVE"],
      ["M-RED", ["m", "red"], "ACTIVE"],
      ["M-BLUE", ["m", "blue"], "INACTIVE"],
    ])
  })

  it("รหัสนำหน้าและรหัสตัวเลือกมาครบ แถวใหม่ในฟอร์มแก้ไขจึงใช้ได้", () => {
    const [size, color] = withOptions.attributes
    const coded = { ...size, options: size.options.map((o) => ({ ...o, code: `X${o.id}` })) }
    const form = toFormValues({ ...withOptions, skuPrefix: "CK", attributes: [coded, color] })
    expect(form.skuPrefix).toBe("CK")
    expect(form.attributes[0].options.map((o) => o.code)).toEqual(["Xs", "Xm", "Xl"])
    expect(toPayload({ ...form, skuPrefix: "" }).skuPrefix).toBeNull()
  })

  it("กลุ่มรูปในฟอร์มมีครบทุกชุด รวมชุดที่ยังไม่มีรูป", () => {
    const form = toFormValues(withOptions)
    expect(form.imageGroups.map((g) => [g.optionIds, g.images.length])).toEqual([
      [["red"], 0],
      [["blue"], 1],
    ])
    expect(form.attributes[0].status).toBe("INACTIVE")
  })

  it("แถวใหม่ส่งสต็อกเริ่มต้น แถวเดิมไม่ส่ง", () => {
    const form = toFormValues(withOptions)
    const added = { ...form.skus[0], id: undefined, stock: 9 }
    const { skus } = toPayload({ ...form, skus: [added, form.skus[1]] })
    expect(skus.map((s) => s.initialStock)).toEqual([9, undefined])
  })
})
