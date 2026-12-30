import { defineModule } from "@/lib/define-module"
import { MODULE_PAGES } from "@/lib/module-pages"

export const CUSTOMER = defineModule(MODULE_PAGES.customer.name, {
  key: "customer",
  path: MODULE_PAGES.customer.path,
  feature: MODULE_PAGES.customer.feature,
})

// ต้องตรงกับ customer.schema.ts ของ API
export const MAX_SEARCH_LENGTH = 200

export const ADD_CUSTOMER_TEXT = "เพิ่มลูกค้า"

/** ต้องตรงกับ sortBy ของ API และ id ของคอลัมน์ */
export const CUSTOMER_SORTS = [
  "name",
  "phone",
  "email",
  "orderCount",
  "totalSpent",
  "lastOrderedAt",
] as const
