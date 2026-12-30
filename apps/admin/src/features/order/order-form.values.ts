import type { CustomerType } from "@/features/customer"
import type { PaymentType, SlipFile } from "@/features/payment"

import type { OrderType } from "./order.types"

export type ReferenceImage = {
  path: string
  /**
   * ลิงก์ของไฟล์ในเครื่อง null = รูปที่อยู่ในออเดอร์แล้ว ให้หาลิงก์ด้วย `useImageLinks`
   * ไม่เก็บลิงก์จาก API เพราะหมดอายุใน 10 นาที แต่ฟอร์มอาจเปิดนานกว่านั้น
   */
  url: string | null
}

export type SkuItem = {
  type: "SKU"
  key: string
  skuId: string
  sku: string
  name: string
  variantLabel: string | null
  coverUrl: string | null
  unitPrice: string
  quantity: string
  /** สต็อกหักยอดจองตอนที่เพิ่ม ติดลบได้เมื่อจองเกินไปแล้ว */
  available: number
  /** API ไม่รับรายการนี้ เพราะราคาหรือสถานะเปลี่ยนไปหลังเพิ่ม */
  refusal: Pick<OrderType.RefusedItem, "reason" | "currentPrice"> | null
  /** มี = อยู่ในออเดอร์แล้ว จึงใช้ราคาเดิมเสมอ */
  saved?: {
    id: string
    quantity: number
    /** สินค้าไม่ได้ขายแล้ว เพิ่มจำนวนเกินนี้ไม่ได้ null = ยังขายอยู่ */
    maxQuantity: number | null
  }
}

export type CustomItem = {
  type: "CUSTOM"
  key: string
  name: string
  details: string
  cakeMessage: string
  unitPrice: string
  quantity: string
  images: ReferenceImage[]
  /** มี = อยู่ในออเดอร์แล้ว */
  saved?: { id: string }
}

export type OrderFormItem = SkuItem | CustomItem

/** ช่องที่ไม่ได้ใช้กับตัวเลือกปัจจุบันยังเก็บค่าไว้ เผื่อเลือกกลับ และไม่ถูกส่งไป API */
export type OrderFormValues = {
  customerType: "CUSTOMER" | "WALK_IN"
  customerId: string
  walkInName: string
  walkInPhone: string
  channel: OrderType.Channel | ""
  allergyNote: string
  items: OrderFormItem[]
  instructions: string
  /** YYYY-MM-DD ตามเวลาไทย */
  dueDay: string
  /** HH:mm ตามเวลาไทย */
  dueTime: string
  fulfillment: OrderType.Fulfillment | ""
  address: CustomerType.Address | null
  deliveryFee: string
  discount: string
  discountReason: string
  /** ค่าว่าง = ยังไม่เลือก */
  paymentChoice: "DEPOSIT" | "FULL" | "NONE" | ""
  paymentMethod: PaymentType.Method | ""
  /** null = ใช้มัดจำขั้นต่ำ ซึ่งเปลี่ยนตามยอดรวมจนกว่าจะพิมพ์เอง */
  depositAmount: string | null
  paymentSlip: SlipFile | null
  paymentReason: string
}

export const ORDER_STEPS = [
  { id: "customer", title: "ลูกค้าและช่องทาง" },
  { id: "items", title: "สินค้า" },
  { id: "fulfillment", title: "วันและวิธีรับ" },
  { id: "review", title: "ชำระเงินและตรวจสอบ" },
] as const

export type OrderStepId = (typeof ORDER_STEPS)[number]["id"]

export const getInitialValues = (customerId = ""): OrderFormValues => ({
  customerType: "CUSTOMER",
  customerId,
  walkInName: "",
  walkInPhone: "",
  channel: "",
  allergyNote: "",
  items: [],
  instructions: "",
  dueDay: "",
  dueTime: "",
  fulfillment: "",
  address: null,
  deliveryFee: "",
  discount: "",
  discountReason: "",
  paymentChoice: "",
  paymentMethod: "",
  depositAmount: null,
  paymentSlip: null,
  paymentReason: "",
})

export const chooseCustomer = (values: OrderFormValues, customerId: string): OrderFormValues => ({
  ...values,
  customerId,
  address: customerId === values.customerId ? values.address : null,
})

export const chooseCustomerType = (
  values: OrderFormValues,
  customerType: OrderFormValues["customerType"],
): OrderFormValues => ({
  ...values,
  customerType,
  // ลูกค้าหน้าร้านจัดส่งไม่ได้ ให้เลือกใหม่เองดีกว่าเปลี่ยนเป็นรับที่ร้านโดยไม่บอก
  fulfillment:
    customerType === "WALK_IN" && values.fulfillment === "DELIVERY" ? "" : values.fulfillment,
})

/** ที่อยู่ที่เลือกอาจถูกแก้จากหน้าอื่นหลังเลือก จึงใช้ของล่าสุดถ้ายังมีอยู่ */
export const getCurrentAddress = (
  addresses: CustomerType.Address[],
  chosen: CustomerType.Address | null,
) => addresses.find(({ id }) => id === chosen?.id) ?? chosen

/** รวมที่อยู่ที่เลือกไว้แม้จะถูกลบไปแล้ว ไม่งั้นจะส่งที่อยู่ที่ไม่มีใครเห็นในรายการ */
export const getAddressOptions = (
  addresses: CustomerType.Address[],
  chosen: CustomerType.Address | null,
  /** ที่อยู่เดิมของออเดอร์ที่กำลังแก้ ต้องเลือกกลับได้หลังเลือกที่อยู่อื่น */
  saved: CustomerType.Address | null = null,
) => {
  const options = saved ? [saved, ...addresses] : addresses
  return chosen && !options.some(({ id }) => id === chosen.id) ? [...options, chosen] : options
}
