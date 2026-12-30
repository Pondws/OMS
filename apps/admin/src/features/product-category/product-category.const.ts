import { defineModule } from "@/lib/define-module"
import { MODULE_PAGES } from "@/lib/module-pages"

export const PRODUCT_CATEGORY = defineModule(MODULE_PAGES.category.name, {
  key: "product-category",
  path: MODULE_PAGES.category.path,
  feature: MODULE_PAGES.category.feature,
})

/** ต้องตรงกับ sortBy ของ API และ id ของคอลัมน์ */
export const PRODUCT_CATEGORY_SORTS = [
  "name",
  "slug",
  "parent",
  "productCount",
  "status",
  "updatedAt",
] as const
