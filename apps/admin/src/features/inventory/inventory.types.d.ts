import type {
  FilteredSkuResponse,
  ItemResponse,
  MovementResponse,
  MovementRowResponse,
} from "./inventory.response"

export namespace InventoryType {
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

  export interface MovementParams {
    page?: number
    limit?: number
    skuId?: string
    reason?: string
    /** YYYY-MM-DD ตามเวลาไทย */
    startDate?: string
    endDate?: string
  }
}
