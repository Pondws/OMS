import { defineModule } from "@/lib/define-module"

// query key คงเป็น product-variant ไม่ได้เปลี่ยนตาม URL
export const VARIANT_ATTRIBUTE = defineModule("ตัวเลือกสินค้า", {
  key: "product-variant",
  path: "/products/attributes",
})
