import { Status } from "@/types/status-type"

export namespace InventoryType {
  export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK"
  export type AdjustType = "RESTOCK" | "DAMAGED" | "COUNT"

  export interface Item {
    id: string // skuId
    sku: string
    stock: number
    stockStatus: StockStatus
    status: Status
    product: { id: string; name: string; coverUrl: string | null }
    variantLabel: string // เช่น "ดำ / M" ถ้าไม่มีตัวเลือกเป็น ""
    lastMovedAt: string | null
  }

  // export interface ListQuery {
  //   page?: number
  //   limit?: number
  //   search?: string
  //   categoryId?: string
  //   stockStatus?: "all" | "low" | "out"
  // }

  export interface AdjustBody {
    skuId: string
    type: AdjustType
    quantity: number
    note?: string
  }

  export type MovementReason =
    "INITIAL" | "RESTOCK" | "SALE" | "RETURN" | "DAMAGED" | "COUNT_CORRECTION"

  export interface Movement {
    id: string
    delta: number
    stockAfter: number
    reason: MovementReason
    note: string | null
    createdById: string | null
    createdAt: string
  }

  export interface AdjustResult {
    skuId: string
    stock: number
    stockStatus: StockStatus
    movement: Movement
  }
}
