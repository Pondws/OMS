import { Status } from "@/types/status-type"

export namespace ProductTagType {
  export interface ProductTagForm {
    name: string
    status: Status
  }
  export interface ProductTag extends ProductTagForm {
    id: string
    createdAt: string
    updatedAt: string
  }
}
