import type { ProductSetFormValues, SetGroupValues, SetOptionValues } from "./product-set.schema"
import type { ProductSetType } from "./product-set.types"

export const optionValues = (overrides: Partial<SetOptionValues> = {}): SetOptionValues => ({
  skuId: "sku-1",
  sku: "CK-1",
  productName: "คุกกี้เนย",
  variantLabel: null,
  coverUrl: null,
  price: "40.00",
  stock: 10,
  reserved: 0,
  unavailableReason: null,
  extraPrice: "",
  defaultQuantity: "",
  ...overrides,
})

/** ตัวเลือกที่ต่างกันตามจำนวนที่ขอ */
export const optionList = (count: number, overrides: Partial<SetOptionValues> = {}) =>
  Array.from({ length: count }, (_, index) =>
    optionValues({ skuId: `sku-${index + 1}`, productName: `รส ${index + 1}`, ...overrides }),
  )

export const fixedItem = (overrides: Partial<SetGroupValues> = {}): SetGroupValues => ({
  kind: "FIXED",
  name: "",
  pickCount: "1",
  canRepeat: true,
  maxPerOption: "",
  options: [optionValues({ skuId: "cake", productName: "เค้กวานิลลา", price: "350.00" })],
  ...overrides,
})

export const choiceGroup = (overrides: Partial<SetGroupValues> = {}): SetGroupValues => ({
  kind: "CHOICE",
  name: "คุกกี้",
  pickCount: "6",
  canRepeat: true,
  maxPerOption: "",
  options: optionList(3),
  ...overrides,
})

export const setValues = (
  groups: SetGroupValues[],
  overrides: Partial<ProductSetFormValues> = {},
): ProductSetFormValues => ({
  name: "เซ็ตปีใหม่",
  description: "",
  image: null,
  price: "590",
  status: "ACTIVE",
  groups,
  ...overrides,
})

const option = (
  overrides: Partial<ProductSetType.Option> & Pick<ProductSetType.Option, "skuId" | "productName">,
): ProductSetType.Option => ({
  sku: "CK-1",
  variantLabel: null,
  coverUrl: null,
  price: "40.00",
  stock: 10,
  reserved: 0,
  extraPrice: "0.00",
  defaultQuantity: 0,
  unavailableReason: null,
  ...overrides,
})

/** ตัวอย่าง "เซ็ตปีใหม่" ในแผน ตามรูปแบบที่ API ตอบ */
export const PRODUCT_SET: ProductSetType.ProductSet = {
  id: "set-1",
  name: "เซ็ตปีใหม่",
  description: "ของขวัญ",
  image: null,
  price: "590.00",
  status: "ACTIVE",
  createdAt: "2027-01-01T00:00:00.000Z",
  updatedAt: "2027-01-02T00:00:00.123Z",
  groups: [
    {
      id: "g1",
      name: null,
      pickCount: 1,
      maxPerOption: null,
      options: [option({ skuId: "cake", productName: "เค้กวานิลลา", price: "350.00" })],
    },
    {
      id: "g2",
      name: "เครื่องดื่ม",
      pickCount: 1,
      maxPerOption: null,
      options: [
        option({ skuId: "tea", productName: "ชา", price: "60.00", defaultQuantity: 1 }),
        option({ skuId: "cocoa", productName: "โกโก้", price: "60.00", extraPrice: "15.00" }),
      ],
    },
    {
      id: "g3",
      name: "คุกกี้",
      pickCount: 6,
      maxPerOption: 4,
      options: [
        option({ skuId: "butter", productName: "คุกกี้เนย", variantLabel: "ชิ้นเล็ก" }),
        option({ skuId: "nut", productName: "คุกกี้แมคาเดเมีย", extraPrice: "10.00" }),
      ],
    },
  ],
  minSaving: "20.00",
  maxPrice: "645.00",
  isSellable: true,
  blockers: [],
  available: 3,
}
