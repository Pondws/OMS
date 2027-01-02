import type { SortParams } from "@/lib/list-sort"
import type { PaginationType } from "@/types/pagination-type"
import { Status } from "@/types/status-type"

import type { PRODUCT_CATEGORY_SORTS } from "./product-category.const"

export namespace ProductCategoryType {
  export type ListParams = PaginationType & SortParams<(typeof PRODUCT_CATEGORY_SORTS)[number]>
  export interface Image {
    path: string
    url: string
  }
  export interface ProductCategoryForm {
    name: string
    slug: string
    status: Status
    /** null คือเป็นหมวดหลัก */
    parentId: string | null
    /** null คือเอารูปออก */
    imagePath: string | null
    /** ค่าที่ได้ตอนโหลด ส่งเฉพาะตอนแก้ไข */
    updatedAt?: string
  }
  export interface ProductCategory {
    id: string
    name: string
    /** หมวดหมู่ที่สร้างก่อนมี slug เป็น null จนกว่าจะแก้ไข */
    slug: string | null
    status: Status
    image: Image | null
    parent: { id: string; name: string } | null
    childCount: number
    createdAt: string
    updatedAt: string
  }
  export interface ListItem extends ProductCategory {
    /** รวมสินค้าของหมวดย่อย ไม่นับสินค้าที่ถูกลบ */
    productCount: number
    /** ตำแหน่งในกลุ่มหมวดระดับเดียวกันทั้งหมด ไม่ใช่เฉพาะหน้านี้ */
    isFirst: boolean
    isLast: boolean
  }
  export interface CategoryOption {
    value: string
    label: string
    status: Status
  }
}
