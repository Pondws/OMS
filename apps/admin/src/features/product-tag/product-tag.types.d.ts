import type { SortParams } from "@/lib/list-sort"
import type { PaginationType } from "@/types/pagination-type"
import { Status } from "@/types/status-type"

import type { TagColor } from "./product-tag.colors"
import type { PRODUCT_TAG_SORTS } from "./product-tag.const"

export namespace ProductTagType {
  export type ListParams = PaginationType & SortParams<(typeof PRODUCT_TAG_SORTS)[number]>
  export interface ProductTagForm {
    name: string
    status: Status
    color: TagColor
    description: string
    /** ค่าที่ได้ตอนโหลด ส่งเฉพาะตอนแก้ไข */
    updatedAt?: string
  }
  export interface ProductTag extends Omit<ProductTagForm, "description" | "updatedAt"> {
    id: string
    description: string | null
    createdAt: string
    updatedAt: string
  }
  export interface ListItem extends ProductTag {
    /** ไม่นับสินค้าที่ถูกลบ */
    productCount: number
  }
}
