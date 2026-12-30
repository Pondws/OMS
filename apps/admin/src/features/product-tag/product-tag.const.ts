import { defineModule } from "@/lib/define-module"
import { MODULE_PAGES } from "@/lib/module-pages"

export const PRODUCT_TAG = defineModule(MODULE_PAGES.tag.name, {
  key: "product-tag",
  path: MODULE_PAGES.tag.path,
  feature: MODULE_PAGES.tag.feature,
})

/** ต้องตรงกับ sortBy ของ API และ id ของคอลัมน์ */
export const PRODUCT_TAG_SORTS = ["name", "productCount", "status", "createdAt"] as const
