import { defineModule } from "@/lib/define-module"
import { MODULE_PAGES } from "@/lib/module-pages"
import type { Status } from "@/types/status-type"

import type { ProductFormValues } from "./product.schema"

export const PRODUCT = defineModule(MODULE_PAGES.product.name, {
  key: "product",
  path: MODULE_PAGES.product.path,
  feature: MODULE_PAGES.product.feature,
})

// ต้องตรงกับ product.schema.ts ของ API
export const MAX_IMAGES = 5
export const MAX_ATTRIBUTES = 3
export const MAX_SKUS = 200
export const MAX_TAGS = 50
export const MAX_SELECTED_OPTIONS = 50
export const MAX_SEARCH_LENGTH = 200
export const MAX_SKU_LENGTH = 64
export const MAX_SKU_PREFIX_LENGTH = 20

export const SALE_STATUS_TEXT: Record<Status, string> = { ACTIVE: "เปิดขาย", INACTIVE: "ปิดขาย" }

export const SALE_STATUS_FILTER = [
  { label: "ทุกสถานะ", value: "" },
  { label: SALE_STATUS_TEXT.ACTIVE, value: "ACTIVE" },
  { label: SALE_STATUS_TEXT.INACTIVE, value: "INACTIVE" },
]

export const DEFAULT_VALUES: ProductFormValues = {
  name: "",
  slug: "",
  slugEdited: false,
  skuPrefix: "",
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
      skuEdited: false,
      price: "",
      compareAtPrice: "",
      stock: 0,
      weightGrams: null,
      status: "ACTIVE",
    },
  ],
}

/** ต้องตรงกับ sortBy ของ API และ id ของคอลัมน์ */
export const PRODUCT_SORTS = [
  "name",
  "category",
  "skuCount",
  "minPrice",
  "totalStock",
  "status",
  "updatedAt",
] as const
