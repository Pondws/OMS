import { Status } from "@/types/status-type"

export namespace ProductCategoryType {
  export interface ProductCategoryForm {
    name: string
    status: Status
  }
  export interface ProductCategory extends ProductCategoryForm {
    id: string
    createdAt: string
    updatedAt: string
  }
  export interface ListItem extends ProductCategory {
    /** ไม่นับสินค้าที่ถูกลบ */
    productCount: number
  }
}
