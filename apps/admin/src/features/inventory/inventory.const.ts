import { MODULE_PAGES } from "@/lib/module-pages"

import type { InventoryType } from "./inventory.types"

export const LOW_STOCK = 5

// ต้องตรงกับ inventory.schema.ts ของ API
export const MAX_STOCK_QUANTITY = 1_000_000

export const INVENTORY = {
  name: MODULE_PAGES.inventory.name,
  path: () => MODULE_PAGES.inventory.path,
  movementsPath: (skuId: string) =>
    `${MODULE_PAGES.movement.path}?skuId=${encodeURIComponent(skuId)}`,
  queryKey: {
    all: ["inventory"] as const,
    list: (params: object) => ["inventory", "list", params] as const,
    detail: (id: string) => ["inventory", "detail", id] as const,
    movements: (params: object) => ["inventory", "movements", params] as const,
  },
}

export const MOVEMENT_REASON_TEXT: Record<InventoryType.MovementReason, string> = {
  INITIAL: "สต็อกเริ่มต้น",
  RESTOCK: "รับเข้า",
  SALE: "ขาย",
  RETURN: "คืนจากออเดอร์",
  DAMAGED: "เสียหาย / สูญหาย",
  COUNT_CORRECTION: "ปรับตามที่นับได้",
}

export const MOVEMENT_REASON_FILTER = [
  { label: "ทุกประเภท", value: "" },
  ...Object.entries(MOVEMENT_REASON_TEXT).map(([value, label]) => ({ label, value })),
]

export const STOCK_STATUS_OPTIONS = [
  { label: "ทุกสถานะสต็อก", value: "" }, // ค่าว่าง = ไม่ส่งไป API
  { label: "มีสต็อก", value: "IN_STOCK" },
  { label: `ใกล้หมด (≤ ${LOW_STOCK})`, value: "LOW_STOCK" },
  { label: "หมด", value: "OUT_OF_STOCK" },
]

/** ต้องตรงกับ sortBy ของ API และ id ของคอลัมน์ */
export const INVENTORY_SORTS = ["product", "sku", "stock", "stockStatus", "status"] as const

/** ต้องตรงกับ sortBy ของ API และ id ของคอลัมน์ */
export const MOVEMENT_SORTS = [
  "createdAt",
  "product",
  "sku",
  "skuStatus",
  "reason",
  "delta",
  "stockAfter",
  "createdBy",
] as const
