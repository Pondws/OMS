import { Status } from "@/types/status-type"

export namespace ProductCategoryType {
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
  }
  export interface ProductCategory {
    id: string
    name: string
    /** หมวดหมู่ที่สร้างก่อนมี slug เป็น null จนกว่าจะแก้ไข */
    slug: string | null
    status: Status
    image: Image | null
    /** null คือเป็นหมวดหลัก */
    parent: { id: string; name: string } | null
    /** จำนวนหมวดย่อย */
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
  export interface ParentOption {
    value: string
    label: string
    status: Status
  }
}
