import { Status } from "@/types/status-type"

import type { TagColor } from "./product-tag.colors"

export namespace ProductTagType {
  export interface ProductTagForm {
    name: string
    status: Status
    color: TagColor
    description: string
  }
  export interface ProductTag extends Omit<ProductTagForm, "description"> {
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
