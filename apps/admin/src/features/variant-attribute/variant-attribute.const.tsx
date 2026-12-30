import { defineModule } from "@/lib/define-module"
import { MODULE_PAGES } from "@/lib/module-pages"

// query key คงเป็น product-variant ไม่ได้เปลี่ยนตาม URL
export const VARIANT_ATTRIBUTE = defineModule(MODULE_PAGES.attribute.name, {
  key: "product-variant",
  path: MODULE_PAGES.attribute.path,
  feature: MODULE_PAGES.attribute.feature,
})

/** ต้องตรงกับ sortBy ของ API และ id ของคอลัมน์ */
export const VARIANT_ATTRIBUTE_SORTS = [
  "name",
  "code",
  "type",
  "optionCount",
  "productCount",
  "status",
  "updatedAt",
] as const
