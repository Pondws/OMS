import { MODULE_PAGES } from "@/lib/module-pages"

export const LOW_STOCK = 5

// ต้องตรงกับ inventory.schema.ts ของ API
export const MAX_STOCK_QUANTITY = 1_000_000

export const INVENTORY = {
  name: MODULE_PAGES.inventory.name,
  path: () => MODULE_PAGES.inventory.path,
  queryKey: {
    all: ["inventory"] as const,
    list: (params: object) => ["inventory", "list", params] as const,
    detail: (id: string) => ["inventory", "detail", id] as const,
  },
}

export const STOCK_STATUS_OPTIONS = [
  { label: "ทุกสถานะสต็อก", value: "" }, // ค่าว่าง = ไม่ส่งไป API
  { label: "มีสต็อก", value: "IN_STOCK" },
  { label: `ใกล้หมด (≤ ${LOW_STOCK})`, value: "LOW_STOCK" },
  { label: "หมด", value: "OUT_OF_STOCK" },
]
