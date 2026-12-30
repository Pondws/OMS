import type { Feature } from "./permissions"

export const MODULE_PAGES = {
  product: { name: "สินค้า", path: "/products", feature: "product" },
  category: { name: "หมวดหมู่สินค้า", path: "/products/categories", feature: "product" },
  tag: { name: "แท็กสินค้า", path: "/products/tags", feature: "product" },
  attribute: { name: "คุณลักษณะ", path: "/products/attributes", feature: "product" },
  inventory: { name: "สต็อกสินค้า", path: "/inventory", feature: "inventory" },
  movement: {
    name: "ประวัติสต็อก",
    path: "/inventory/movements",
    parentPath: "/inventory",
    feature: "inventory",
  },
  staff: { name: "พนักงาน", path: "/staff", feature: "staff" },
} satisfies Record<string, { name: string; path: string; parentPath?: string; feature: Feature }>
