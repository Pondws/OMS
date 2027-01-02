import type { PaymentType } from "@/features/payment"
import type { SortParams } from "@/lib/list-sort"

import type { ORDER_SORTS } from "./order.const"
import type {
  CountsResponse,
  DetailResponse,
  ListItemResponse,
  ORDER_CHANNELS,
  ORDER_FULFILLMENTS,
  ORDER_PAYMENT_STATUSES,
  ORDER_STATUSES,
  ORDER_STOCK_CHOICES,
  ORDER_VIEWS,
  RefusedSetResponse,
  RefusedSkuResponse,
  SellableSetResponse,
  SellableSkuResponse,
} from "./order.response"
import type { OrderNoteValues } from "./order.schema"

export namespace OrderType {
  export type Status = (typeof ORDER_STATUSES)[number]
  export type PaymentStatus = (typeof ORDER_PAYMENT_STATUSES)[number]
  export type Fulfillment = (typeof ORDER_FULFILLMENTS)[number]
  export type Channel = (typeof ORDER_CHANNELS)[number]
  export type View = (typeof ORDER_VIEWS)[number]

  export type Counts = CountsResponse
  export type ListItem = ListItemResponse
  export type Detail = DetailResponse
  export type LoadedDetail = Detail & {
    /** เวลาที่ได้ลิงก์รูปและสลิปมา ไม่ใช่เวลาที่โหลดออเดอร์ล่าสุด */
    linksLoadedAt: number
  }
  export type Item = Detail["items"][number]
  export type Activity = Detail["activities"][number]
  export type Money = Detail["money"]

  export type StatusStep = Detail["statusSteps"][number]
  export type StockChoice = (typeof ORDER_STOCK_CHOICES)[number]

  /** `from` กับ `updatedAt` คือสิ่งที่หน้าเว็บแสดงอยู่ ถ้าไม่ตรงกับปัจจุบัน API ตอบ 409 */
  export type StatusBody = {
    from: Status
    updatedAt: string
    to: Status
    reason?: string
    stock?: StockChoice
  }

  export type RescheduleBody = {
    updatedAt: string
    dueAt: string
    reason: string
  }

  /** `customerId` คือลูกค้าที่หน้าเว็บแสดงอยู่ (null = ลูกค้าหน้าร้าน) ถ้าไม่ตรงกับปัจจุบัน API ตอบ 409 */
  export type NoteBody = OrderNoteValues & { requestId: string; customerId: string | null }

  export type EraseBody = {
    /** คนล้างเห็นแล้วว่าออเดอร์นี้ยังมีเงินค้าง */
    isOpenMoneyShown: boolean
  }

  export type SellableSku = SellableSkuResponse
  export type SellableSet = SellableSetResponse
  export type SetGroup = SellableSet["groups"][number]
  export type SetOption = SetGroup["options"][number]
  export type RefusedSku = RefusedSkuResponse
  export type RefusedSet = RefusedSetResponse
  export type RefusedItem = RefusedSku | RefusedSet

  export type SearchParams = { search?: string; limit?: number }

  /** ของที่เลือกในกลุ่มที่มีหลายตัวเลือก จำนวนเป็นต่อ 1 เซ็ต */
  export type SetChoice = { groupId: string; options: { skuId: string; quantity: number }[] }

  /** ไม่มีราคา เพราะ API คิดเองจากเซ็ตเวอร์ชัน `setUpdatedAt` ถ้าเซ็ตถูกแก้ไปแล้วตอบ 409 */
  type SetItem = {
    type: "SET"
    setId: string
    setUpdatedAt: string
    quantity: number
    choices: SetChoice[]
  }

  type SkuItem = { type: "SKU"; skuId: string; unitPrice: string; quantity: number }

  type CustomItem = {
    type: "CUSTOM"
    name: string
    details: string
    cakeMessage: string
    unitPrice: string
    quantity: number
    imagePaths: string[]
  }

  type ContentFields = {
    channel: Channel
    dueAt: string
    discount: string
    discountReason?: string
    allergyNote: string
    instructions: string
  }

  /** API ไม่รับช่องที่ไม่ใช่ของวิธีรับหรือประเภทลูกค้านั้น */
  type Recipient =
    | { fulfillment: "PICKUP"; customerId: string }
    | { fulfillment: "PICKUP"; customerName: string; customerPhone: string }
    | {
        fulfillment: "DELIVERY"
        customerId: string
        recipientName: string
        recipientPhone: string
        address: string
        postalCode: string | null
        deliveryFee: string
      }

  export type CreateBody = ContentFields &
    Recipient & {
      requestId: string
      items: (SkuItem | CustomItem | SetItem)[]
      /** ไม่ส่ง = ยังไม่ชำระ */
      payment?: PaymentType.ReceiptBody
    }

  /** แทนที่เนื้อหาทั้งออเดอร์ ถ้า `updatedAt` ไม่ตรงกับปัจจุบัน API ตอบ 409 */
  export type UpdateBody = ContentFields &
    Recipient & {
      updatedAt: string
      items: (
        | SkuItem
        /** สินค้าที่อยู่ในออเดอร์แล้ว ใช้ราคาเดิมเสมอจึงไม่ส่งราคา */
        | { type: "SAVED_SKU"; id: string; quantity: number }
        /** มี id = เปลี่ยนของในเซ็ตที่อยู่ในออเดอร์แล้ว ซึ่งคิดราคาใหม่จากเซ็ตล่าสุด */
        | (SetItem & { id?: string })
        /** เซ็ตที่อยู่ในออเดอร์แล้ว ใช้ของและราคาเดิมเสมอ */
        | { type: "SAVED_SET"; id: string; quantity: number }
        | (CustomItem & { id?: string })
      )[]
    }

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

  export type SortKey = (typeof ORDER_SORTS)[number]

  export interface ListParams extends Partial<Filters>, SortParams<SortKey> {
    page?: number
    limit?: number
    customerId?: string
  }
}
