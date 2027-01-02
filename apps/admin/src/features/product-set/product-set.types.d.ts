import type { SortParams } from "@/lib/list-sort"
import type { Status } from "@/types/status-type"

import type { ProductSetResponse } from "./product-set.response"

export namespace ProductSetType {
  export type ProductSet = ProductSetResponse
  export type Group = ProductSet["groups"][number]
  export type Option = Group["options"][number]
  export type Blocker = ProductSet["blockers"][number]

  export interface ListParams extends SortParams<never> {
    page?: number
    limit?: number
    search?: string
    status?: string
  }

  export interface ProductSetForm {
    name: string
    description: string | null
    imagePath: string | null
    price: string
    status: Status
    /** ส่งเฉพาะตอนแก้ไข เป็นค่าที่ได้ตอนโหลด */
    updatedAt?: string
    groups: {
      name: string | null
      pickCount: number
      maxPerOption: number | null
      options: { skuId: string; extraPrice: string; defaultQuantity: number }[]
    }[]
  }
}
