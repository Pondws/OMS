import { defineModule } from "@/lib/define-module"

import type { ProductFormValues } from "./product.schema"

export const PRODUCT = defineModule("สินค้า", { key: "product", path: "/products" })

// ต้องตรงกับ product.schema.ts ของ API
export const MAX_IMAGES = 5
export const MAX_IMAGE_MB = 5 // ตรงกับ upload-image.middleware.ts ของ API
export const MAX_ATTRIBUTES = 3
export const MAX_SKUS = 200
export const MAX_TAGS = 50
export const MAX_SELECTED_OPTIONS = 50

export const DEFAULT_VALUES: ProductFormValues = {
  name: "",
  slug: "",
  description: "",
  status: "ACTIVE",
  category: null,
  tags: [],
  images: [],
  attributes: [],
  imageGroups: [],
  // สินค้าที่ไม่มีตัวเลือกมี SKU เดียว (key ของชุดค่าว่างคือ "")
  skus: [
    {
      optionIds: [],
      sku: "",
      price: "",
      compareAtPrice: "",
      stock: 0,
      weightGrams: null,
      status: "ACTIVE",
    },
  ],
}
