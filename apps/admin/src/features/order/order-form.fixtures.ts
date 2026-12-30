import type { CustomItem, OrderFormValues, SkuItem } from "./order-form.values"
import { getInitialValues } from "./order-form.values"
import type { OrderType } from "./order.types"

/** 12:00 ของวันที่ 10/03/2026 เวลาไทย */
export const NOW = Date.parse("2026-03-10T05:00:00.000Z")

export const sellableSku = (override: Partial<OrderType.SellableSku> = {}) => ({
  id: "sku-1",
  sku: "CK-01",
  productName: "เค้กช็อกโกแลต",
  variantLabel: "1 ปอนด์",
  coverUrl: null,
  price: "450.00",
  stock: 5,
  reserved: 2,
  ...override,
})

export const skuItem = (override: Partial<SkuItem> = {}): SkuItem => ({
  type: "SKU",
  key: "sku-1",
  skuId: "sku-1",
  sku: "CK-01",
  name: "เค้กช็อกโกแลต",
  variantLabel: "1 ปอนด์",
  coverUrl: null,
  unitPrice: "450.00",
  quantity: "2",
  available: 3,
  refusal: null,
  ...override,
})

export const customItem = (override: Partial<CustomItem> = {}): CustomItem => ({
  type: "CUSTOM",
  key: "cake-1",
  name: "เค้กวันเกิด",
  details: "",
  cakeMessage: "สุขสันต์วันเกิด",
  unitPrice: "1200.5",
  quantity: "1",
  images: [],
  ...override,
})

export const address = {
  id: "address-1",
  label: "บ้าน",
  recipientName: "สมใจ",
  recipientPhone: "0812345678",
  address: "1 ถนนสุขุมวิท",
  postalCode: "10110",
  isDefault: true,
}

/** ออเดอร์จัดส่งที่กรอกครบทุกขั้น */
export const validValues = (override: Partial<OrderFormValues> = {}): OrderFormValues => ({
  ...getInitialValues("customer-1"),
  channel: "LINE",
  items: [skuItem(), customItem()],
  dueDay: "2026-03-11",
  dueTime: "14:00",
  fulfillment: "DELIVERY",
  address,
  deliveryFee: "60",
  paymentChoice: "NONE",
  ...override,
})
