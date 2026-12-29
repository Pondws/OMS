import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { productApi } from "./product.api"

const item = {
  id: "a",
  name: "เค้กส้ม",
  status: "ACTIVE",
  coverUrl: "https://example.com/a.webp",
  category: { id: "c", name: "เค้ก" },
  skuCount: 2,
  minPrice: "690.00",
  maxPrice: "1040.00",
  totalStock: 5,
  remainingStock: 8,
  updatedAt: "2026-01-02T00:00:00.123Z",
}
const withoutSku = { ...item, coverUrl: null, skuCount: 0, minPrice: null, maxPrice: null }
const meta = { total: 2, totalPages: 1 }

const respond = (body: unknown) => vi.spyOn(apiClient, "get").mockResolvedValue({ data: body })

afterEach(() => vi.restoreAllMocks())

describe("productApi.getAll", () => {
  it("ส่งตัวกรองไปกับคำขอ และคืนข้อมูลเมื่อรูปแบบถูก", async () => {
    const get = respond({ data: [item, withoutSku], meta })
    const params = { page: 1, limit: 10, search: "ส้ม", categoryId: "c", status: "ACTIVE" as const }

    await expect(productApi.getAll(params)).resolves.toStrictEqual({
      data: [item, withoutSku],
      meta,
    })
    expect(get).toHaveBeenCalledWith("/products", { params })
  })

  it.each([
    ["ราคาเป็นตัวเลข", { data: [{ ...item, minPrice: 690 }], meta }],
    ["ไม่มีสต็อก", { data: [{ ...item, totalStock: undefined }], meta }],
    ["ไม่มีสต็อกที่เหลือ", { data: [{ ...item, remainingStock: undefined }], meta }],
    ["ไม่ใช่ JSON ของ API", "<html></html>"],
  ])("รูปแบบผิด (%s) เป็น error", async (_label, body) => {
    respond(body)
    await expect(productApi.getAll({})).rejects.toThrow()
  })
})

describe("productApi.getById", () => {
  const image = {
    id: "i",
    path: "products/a.webp",
    url: "https://x.test/a",
    alt: null,
    sortOrder: 0,
  }
  const detail = {
    id: "a",
    name: "เค้กส้ม",
    slug: "orange-cake",
    skuPrefix: null,
    description: null,
    status: "ACTIVE",
    updatedAt: "2026-01-02T00:00:00.123Z",
    category: { id: "c", name: "เค้ก" },
    tags: [{ id: "t", name: "ขายดี" }],
    attributes: [
      {
        attributeId: "size",
        name: "ขนาด",
        status: "INACTIVE",
        showImage: true,
        options: [{ id: "s", name: "S", code: null, colorHex: null }],
      },
    ],
    skus: [
      {
        id: "k",
        sku: "S",
        price: "690",
        compareAtPrice: null,
        stock: 3,
        weightGrams: null,
        status: "ACTIVE",
        optionIds: ["s"],
      },
    ],
    images: [image],
    imageGroups: [{ id: "g", optionIds: ["s"], images: [{ ...image, id: "j" }] }],
  }

  it("คืนข้อมูลเมื่อรูปแบบถูก", async () => {
    const get = respond({ data: detail })
    await expect(productApi.getById("a")).resolves.toStrictEqual(detail)
    expect(get).toHaveBeenCalledWith("/products/a")
  })

  it.each([
    ["ไม่มี updatedAt", { ...detail, updatedAt: undefined }],
    ["ไม่มีรหัสนำหน้า SKU", { ...detail, skuPrefix: undefined }],
    ["SKU ไม่มีสต็อก", { ...detail, skus: [{ ...detail.skus[0], stock: undefined }] }],
    ["ไม่มีกลุ่มรูป", { ...detail, imageGroups: undefined }],
  ])("รูปแบบผิด (%s) เป็น error", async (_label, data) => {
    respond({ data })
    await expect(productApi.getById("a")).rejects.toThrow()
  })
})
