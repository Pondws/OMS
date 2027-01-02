import { expect, it } from "vitest"

import {
  choiceGroup,
  fixedItem,
  optionList,
  optionValues,
  PRODUCT_SET,
  setValues,
} from "./product-set.fixtures"
import { toFormValues, toPayload } from "./product-set.mapper"
import { productSetSchema } from "./product-set.schema"

it("โหลดแล้วบันทึกโดยไม่แก้อะไร ได้เซ็ตเดิมครบทั้ง 3 แบบ", () => {
  const values = productSetSchema.parse(toFormValues(PRODUCT_SET))
  expect(toPayload(values)).toEqual({
    name: "เซ็ตปีใหม่",
    description: "ของขวัญ",
    imagePath: null,
    price: "590.00",
    status: "ACTIVE",
    updatedAt: PRODUCT_SET.updatedAt,
    groups: [
      {
        name: null,
        pickCount: 1,
        maxPerOption: null,
        options: [{ skuId: "cake", extraPrice: "0", defaultQuantity: 0 }],
      },
      {
        name: "เครื่องดื่ม",
        pickCount: 1,
        maxPerOption: null,
        options: [
          { skuId: "tea", extraPrice: "0", defaultQuantity: 1 },
          { skuId: "cocoa", extraPrice: "15.00", defaultQuantity: 0 },
        ],
      },
      {
        name: "คุกกี้",
        pickCount: 6,
        maxPerOption: 4,
        options: [
          { skuId: "butter", extraPrice: "0", defaultQuantity: 0 },
          { skuId: "nut", extraPrice: "10.00", defaultQuantity: 0 },
        ],
      },
    ],
  })
})

it("ซ้ำไม่ได้ในฐานข้อมูลคือ 1 ส่วน null คือไม่จำกัด", () => {
  const [, , cookies] = PRODUCT_SET.groups
  const load = (maxPerOption: number | null) =>
    toFormValues({ ...PRODUCT_SET, groups: [{ ...cookies, maxPerOption }] }).groups[0]

  expect(load(1)).toMatchObject({ canRepeat: false, maxPerOption: "" })
  expect(load(null)).toMatchObject({ canRepeat: true, maxPerOption: "" })
  expect(load(4)).toMatchObject({ canRepeat: true, maxPerOption: "4" })
})

it("ไม่ส่งค่าที่ค้างในช่องซึ่งถูกซ่อน", () => {
  const { groups } = toPayload(
    setValues([
      fixedItem({
        name: "ค้าง",
        options: [optionValues({ extraPrice: "5", defaultQuantity: "3" })],
      }),
      choiceGroup({
        pickCount: "1",
        maxPerOption: "4",
        options: optionList(2, { defaultQuantity: "3" }),
      }),
      choiceGroup({ canRepeat: false, maxPerOption: "4" }),
    ]),
  )
  expect(groups[0]).toMatchObject({
    name: null,
    options: [{ extraPrice: "0", defaultQuantity: 0 }],
  })
  expect(groups[1]).toMatchObject({
    maxPerOption: null,
    options: [{ defaultQuantity: 0 }, { defaultQuantity: 0 }],
  })
  expect(groups[2].maxPerOption).toBe(1)
})

it("สร้างใหม่ไม่ส่ง updatedAt และช่องที่ว่างส่งเป็น null", () => {
  const payload = toPayload(setValues([fixedItem()]))
  expect(payload).toMatchObject({ description: null, imagePath: null })
  expect(payload.updatedAt).toBeUndefined()
})
