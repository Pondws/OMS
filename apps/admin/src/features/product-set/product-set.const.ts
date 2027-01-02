import { defineModule } from "@/lib/define-module"
import { MODULE_PAGES } from "@/lib/module-pages"

export const PRODUCT_SET = defineModule(MODULE_PAGES.productSet.name, {
  key: "product-set",
  path: MODULE_PAGES.productSet.path,
  feature: MODULE_PAGES.productSet.feature,
})

// ต้องตรงกับ product-set.schema.ts ของ API
export const MAX_GROUPS = 10
export const MAX_OPTIONS = 50
export const MAX_PICK = 99
export const SET_LENGTH = { name: 200, description: 5000, groupName: 100 }
export const MAX_SEARCH_LENGTH = 200
