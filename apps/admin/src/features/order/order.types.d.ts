import type {
  DetailResponse,
  ListItemResponse,
  ORDER_FULFILLMENTS,
  ORDER_PAYMENT_STATUSES,
  ORDER_STATUSES,
  ORDER_VIEWS,
} from "./order.response"

export namespace OrderType {
  export type Status = (typeof ORDER_STATUSES)[number]
  export type PaymentStatus = (typeof ORDER_PAYMENT_STATUSES)[number]
  export type Fulfillment = (typeof ORDER_FULFILLMENTS)[number]
  export type View = (typeof ORDER_VIEWS)[number]

  export type ListItem = ListItemResponse
  export type Detail = DetailResponse
  export type Item = Detail["items"][number]
  export type Image = Item["images"][number]
  export type Activity = Detail["activities"][number]
  export type Money = Detail["money"]

  /** ค่าว่าง = ไม่กรอง */
  export type Filters = {
    view: View
    search: string
    status: string
    paymentStatus: string
    fulfillment: string
    startDate: string
    endDate: string
  }

  export interface ListParams extends Partial<Filters> {
    page?: number
    limit?: number
    customerId?: string
    sort?: "dueAt" | "dueAtDesc"
  }
}
