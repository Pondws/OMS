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
    createdAt: string
    updatedAt: string
  }
  export interface ListItem extends ProductCategory {
    /** ไม่นับสินค้าที่ถูกลบ */
    productCount: number
  }
}
