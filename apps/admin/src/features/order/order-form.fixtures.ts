import { getEditValues } from "./order-form.saved"
import { toSetItem, type SetPicks } from "./order-form.sets"
import type { CustomItem, OrderFormValues, SetItem, SkuItem } from "./order-form.values"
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

const setOption = (
  skuId: string,
  productName: string,
  override: Partial<OrderType.SetOption> = {},
): OrderType.SetOption => ({
  skuId,
  productName,
  variantLabel: null,
  coverUrl: null,
  extraPrice: "0.00",
  defaultQuantity: 0,
  stock: 12,
  reserved: 2,
  isSellable: true,
  ...override,
})

/** เซ็ตตัวอย่างในแผน ทุกตัวเหลือขาย 10 */
export const cookieSet = (): OrderType.SellableSet => ({
  id: "set-1",
  name: "เซ็ตปีใหม่",
  coverUrl: null,
  price: "590.00",
  updatedAt: "2026-03-01T00:00:00.000Z",
  available: 3,
  groups: [
    {
      id: "fixed",
      name: null,
      pickCount: 1,
      maxPerOption: null,
      isFixed: true,
      options: [setOption("cake", "เค้กวานิลลา")],
    },
    {
      id: "drink",
      name: "เครื่องดื่ม",
      pickCount: 1,
      maxPerOption: null,
      isFixed: false,
      options: [
        setOption("tea", "ชา", { defaultQuantity: 1 }),
        setOption("coffee", "กาแฟ"),
        setOption("cocoa", "โกโก้", { extraPrice: "15.00" }),
      ],
    },
    {
      id: "cookie",
      name: "คุกกี้",
      pickCount: 6,
      maxPerOption: null,
      isFixed: false,
      options: [
        setOption("butter", "เนย"),
        setOption("nut", "แมคาเดเมีย", { extraPrice: "10.00" }),
        setOption("choc", "ช็อกโกแลต"),
      ],
    },
  ],
})

export const setItem = (picks: SetPicks, override: Partial<SetItem> = {}): SetItem => ({
  ...toSetItem(cookieSet(), picks),
  ...override,
})

/** เซ็ตที่อยู่ในออเดอร์จาก API */
export const savedSetLine = (override: Partial<OrderType.Item> = {}): OrderType.Item => ({
  id: "line-1",
  type: "SET",
  skuId: null,
  setId: "set-1",
  components: [
    {
      skuId: "butter",
      groupName: "คุกกี้",
      name: "เนย",
      variantLabel: null,
      quantity: 4,
      extraPrice: "0.00",
      available: 10,
    },
  ],
  name: "เซ็ตปีใหม่",
  variantLabel: null,
  skuCode: null,
  details: null,
  cakeMessage: null,
  unitPrice: "625.00",
  quantity: 2,
  sale: { available: 2, maxQuantity: null, canChange: true },
  lineTotal: "1250.00",
  images: [],
  ...override,
})

/** เซ็ตที่บันทึกแล้วซึ่งเลือกตามที่ระบุจาก `cookieSet` */
export const savedSetOf = (picks: SetPicks, override: Partial<OrderType.Item> = {}) => {
  const { components, unitPrice } = toSetItem(cookieSet(), picks)
  return savedSetLine({ components, unitPrice, ...override })
}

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

/** ออเดอร์จาก API ที่ยังแก้ได้ */
export const orderDetail = (override: Partial<OrderType.Detail> = {}): OrderType.Detail => ({
  id: "order-1",
  number: 1042,
  status: "PENDING",
  channel: "LINE",
  fulfillment: "DELIVERY",
  // วินาทีไม่แสดงในฟอร์ม
  dueAt: "2026-03-11T07:00:30.000Z",
  createdAt: "2026-03-01T00:00:00.000Z",
  updatedAt: "2026-03-01T00:00:00.123Z",
  customer: { id: "customer-1", allergies: null, isDeleted: false },
  customerName: "สมใจ",
  customerPhone: "0812345678",
  recipientName: "สมใจ",
  recipientPhone: "0812345678",
  address: "1 ถนนสุขุมวิท",
  postalCode: "10110",
  allergyNote: "ถั่ว",
  instructions: null,
  money: {
    itemsTotal: "2100.50",
    discount: "50.00",
    discountReason: "ลูกค้าประจำ",
    deliveryFee: "60.00",
    total: "2110.50",
    paymentStatus: "UNPAID",
    netReceived: "0.00",
    depositRequired: "1055.25",
    depositMissing: "0.00",
    outstanding: "2110.50",
    amountToReturn: "0.00",
    pendingAmount: "0.00",
    receivable: "2110.50",
    depositShortfall: "1055.25",
    actions: [],
  },
  editing: { isAllowed: true, blocker: null },
  rescheduling: { isAllowed: true, blocker: null },
  personalData: null,
  statusSteps: [],
  items: [
    {
      id: "item-1",
      type: "SKU",
      skuId: "sku-1",
      setId: null,
      components: [],
      name: "เค้กช็อกโกแลต",
      variantLabel: "1 ปอนด์",
      skuCode: "CK-01",
      details: null,
      cakeMessage: null,
      unitPrice: "450.00",
      quantity: 2,
      sale: { available: 3, maxQuantity: null, canChange: false },
      lineTotal: "900.00",
      images: [],
    },
    {
      id: "item-2",
      type: "CUSTOM",
      skuId: null,
      setId: null,
      components: [],
      name: "เค้กวันเกิด",
      variantLabel: null,
      skuCode: null,
      details: null,
      cakeMessage: "HBD",
      unitPrice: "1200.50",
      quantity: 1,
      sale: null,
      lineTotal: "1200.50",
      images: [{ path: "references/a.webp", url: null, smallUrl: null }],
    },
  ],
  payments: [],
  activities: [],
  ...override,
})

export const savedItems = () => getEditValues(orderDetail()).items as [SkuItem, CustomItem]
