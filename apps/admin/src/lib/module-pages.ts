import type { Feature } from "./permissions"

export const MODULE_PAGES = {
  dashboard: { name: "แดชบอร์ด", path: "/dashboard", feature: "order" },
  product: { name: "สินค้า", path: "/products", feature: "product" },
  productSet: { name: "เซ็ตสินค้า", path: "/products/sets", feature: "product" },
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
  order: {
    name: "ออเดอร์",
    path: "/orders",
    recordName: "รายละเอียดออเดอร์",
    feature: "order",
  },
  production: {
    name: "งานผลิต",
    path: "/production",
    recordName: "ใบงาน",
    feature: "production",
  },
  schedule: { name: "ตารางนัด", path: "/schedule", feature: "order" },
  payment: { name: "รายการเงิน", path: "/payments", feature: "payment" },
  customer: {
    name: "ลูกค้า",
    path: "/customers",
    recordName: "ข้อมูลลูกค้า",
    feature: "customer",
  },
  salesReport: { name: "รายงานยอดขาย", path: "/reports/sales", feature: "report" },
  paymentReport: { name: "รายงานการเงิน", path: "/reports/payments", feature: "report" },
  productReport: { name: "รายงานสินค้าขายดี", path: "/reports/products", feature: "report" },
  staff: { name: "พนักงาน", path: "/staff", feature: "staff" },
} satisfies Record<
  string,
  {
    name: string
    path: string
    parentPath?: string
    /** ชื่อหน้าของแต่ละรายการ ใส่เมื่อเป็นหน้ารายละเอียด ไม่ใช่ฟอร์มแก้ไข */
    recordName?: string
    feature: Feature
  }
>
