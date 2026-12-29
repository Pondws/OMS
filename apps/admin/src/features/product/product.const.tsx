import { defineModule } from "@/lib/define-module"
import { MODULE_PAGES } from "@/lib/module-pages"

import type { ProductFormValues } from "./product.schema"

export const PRODUCT = defineModule(MODULE_PAGES.product.name, {
  key: "product",
  path: MODULE_PAGES.product.path,
})

// ต้องตรงกับ product.schema.ts ของ API
export const MAX_IMAGES = 5
export const MAX_ATTRIBUTES = 3
export const MAX_SKUS = 200
export const MAX_TAGS = 50
export const MAX_SELECTED_OPTIONS = 50
export const MAX_SEARCH_LENGTH = 200
export const MAX_SKU_LENGTH = 64

export const SALE_STATUS_FILTER = [
  { label: "ทุกสถานะ", value: "" },
  { label: "เปิดขาย", value: "ACTIVE" },
  { label: "ปิดขาย", value: "INACTIVE" },
]

export const DEFAULT_VALUES: ProductFormValues = {
  name: "",
  slug: "",
  slugEdited: false,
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
