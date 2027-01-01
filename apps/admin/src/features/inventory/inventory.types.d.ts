import type { SortParams } from "@/lib/list-sort"
import type { PaginationType } from "@/types/pagination-type"

import type { INVENTORY_SORTS, MOVEMENT_SORTS } from "./inventory.const"
import type {
  CountsResponse,
  FilteredSkuResponse,
  ItemResponse,
  MovementResponse,
  MovementRowResponse,
} from "./inventory.response"

export namespace InventoryType {
  export type Counts = CountsResponse
  export type Item = ItemResponse
  export type StockStatus = Item["stockStatus"]
  export type AdjustType = "RESTOCK" | "DAMAGED" | "COUNT"

  export interface AdjustBody {
    skuId: string
    type: AdjustType
    quantity: number
    note?: string
  }

  export type Movement = MovementResponse
  export type MovementRow = MovementRowResponse
  export type MovementReason = Movement["reason"]
  export type FilteredSku = FilteredSkuResponse

  export type ListParams = PaginationType & SortParams<(typeof INVENTORY_SORTS)[number]>

  export interface MovementParams extends SortParams<(typeof MOVEMENT_SORTS)[number]> {
    page?: number
    limit?: number
    skuId?: string
    reason?: string
    /** YYYY-MM-DD ตามเวลาไทย */
    startDate?: string
    endDate?: string
  }
}
