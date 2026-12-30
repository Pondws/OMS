import type {
  AddressResponse,
  DetailResponse,
  ListItemResponse,
  OpenMoneyOrderResponse,
} from "./customer.response"
import type { CustomerFormValues } from "./customer.schema"

export namespace CustomerType {
  export type ListItem = ListItemResponse
  export type Detail = DetailResponse
  export type Address = AddressResponse
  export type OpenMoneyOrder = OpenMoneyOrderResponse
  export interface DeleteBody {
    id: string
    /** ออเดอร์ที่มีเงินค้างซึ่งแสดงในกล่องยืนยันแล้ว API ไม่ลบถ้ามีออเดอร์อื่นที่ค้างอยู่ */
    shownOrderIds: string[]
  }
  /** ค่าที่เติมให้ก่อนในฟอร์มเพิ่มลูกค้า */
  export type Initial = Partial<Pick<CustomerFormValues, "name" | "phone" | "email">>
  export type UpdateBody = CustomerFormValues & { updatedAt: string }

  export interface ListParams {
    page?: number
    limit?: number
    search?: string
  }
}
