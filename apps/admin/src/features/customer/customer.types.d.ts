import type { AddressResponse, DetailResponse, ListItemResponse } from "./customer.response"
import type { CustomerFormValues } from "./customer.schema"

export namespace CustomerType {
  export type ListItem = ListItemResponse
  export type Detail = DetailResponse
  export type Address = AddressResponse
  /** ค่าที่เติมให้ก่อนในฟอร์มเพิ่มลูกค้า */
  export type Initial = Partial<Pick<CustomerFormValues, "name" | "phone" | "email">>
  export type UpdateBody = CustomerFormValues & { updatedAt: string }

  export interface ListParams {
    page?: number
    limit?: number
    search?: string
  }
}
