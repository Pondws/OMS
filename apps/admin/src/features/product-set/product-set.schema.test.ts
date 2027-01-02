import { describe, expect, it } from "vitest"

import { choiceGroup, fixedItem, optionList, optionValues, setValues } from "./product-set.fixtures"
import { productSetSchema, type ProductSetFormValues } from "./product-set.schema"

const errorsOf = (values: ProductSetFormValues) =>
  Object.fromEntries(
    (productSetSchema.safeParse(values).error?.issues ?? []).map(({ path, message }) => [
      path.join("."),
      message,
    ]),
  )

const withDefaults = (quantities: string[]) =>
  optionList(quantities.length).map((option, index) => ({
    ...option,
    defaultQuantity: quantities[index],
  }))

describe("เซ็ตที่ใช้ได้", () => {
  it.each([
    ["ของตายตัวสองอย่าง", [fixedItem(), fixedItem()]],
    ["SKU เดียว 6 ชิ้น", [fixedItem({ pickCount: "6" })]],
    [
      "เปลี่ยนชิ้นหนึ่งโดยบวกราคา",
      [
        fixedItem(),
        choiceGroup({
          pickCount: "1",
          options: [
            optionValues({ skuId: "tea", defaultQuantity: "1" }),
            optionValues({ skuId: "cocoa", extraPrice: "15.50" }),
          ],
        }),
      ],
    ],
    ["เลือก N ชิ้น ซ้ำได้ไม่จำกัด", [choiceGroup()]],
    ["เลือก N ชิ้น ไม่ซ้ำ", [choiceGroup({ pickCount: "3", canRepeat: false })]],
    ["เลือก N ชิ้น จำกัดการซ้ำ", [choiceGroup({ maxPerOption: "2" })]],
    ["SKU เดียวกันอยู่คนละกลุ่ม", [choiceGroup(), choiceGroup({ name: "คุกกี้รอบสอง" })]],
    ["ตัวเริ่มต้นครบพอดี", [choiceGroup({ options: withDefaults(["4", "", "2"]) })]],
    [
      "SKU เดิมที่ปิดขาย",
      [fixedItem({ pickCount: "2", options: [optionValues({ unavailableReason: "INACTIVE" })] })],
    ],
  ])("%s", (_name, groups) => {
    expect(errorsOf(setValues(groups))).toEqual({})
  })
})

describe("ข้อมูลเซ็ต", () => {
  it("แจ้งทุกช่องที่ผิดพร้อมกัน รวมของในเซ็ต", () => {
    expect(errorsOf(setValues([choiceGroup({ name: "" })], { name: " ", price: "" }))).toEqual({
      name: "กรุณากรอกชื่อเซ็ต",
      price: "กรุณากรอกราคาเซ็ต",
      "groups.0.name": "กรุณากรอกชื่อกลุ่ม",
    })
  })

  it.each([
    ["0", "ราคาต้องมากกว่า 0"],
    ["0.00", "ราคาต้องมากกว่า 0"],
    ["12.345", "รูปแบบราคาไม่ถูกต้อง"],
  ])("ราคา %s ใช้ไม่ได้", (price, message) => {
    expect(errorsOf(setValues([fixedItem(), fixedItem()], { price }))).toEqual({ price: message })
  })
})

describe("กฎของทั้งเซ็ต ตรงกับ API", () => {
  it("ต้องมีของ และรวมอย่างน้อย 2 ชิ้น", () => {
    expect(errorsOf(setValues([]))).toEqual({ groups: "ต้องมีของในเซ็ต" })
    expect(errorsOf(setValues([fixedItem()]))).toEqual({
      groups: "ในเซ็ตต้องมีของรวมอย่างน้อย 2 ชิ้น",
    })
  })

  it("ไม่เกิน 10 กลุ่ม และตัวเลือกรวมไม่เกิน 50", () => {
    expect(errorsOf(setValues(Array.from({ length: 11 }, () => fixedItem())))).toEqual({
      groups: "มีได้ไม่เกิน 10 กลุ่ม",
    })
    expect(errorsOf(setValues([choiceGroup({ options: optionList(50) })]))).toEqual({})
    expect(errorsOf(setValues([choiceGroup({ options: optionList(51) })]))).toEqual({
      groups: "ตัวเลือกรวมกันได้ไม่เกิน 50 รายการ",
    })
  })

  it("ชื่อกลุ่มซ้ำกันไม่ได้ ไม่สนตัวพิมพ์เล็กใหญ่", () => {
    expect(
      errorsOf(setValues([choiceGroup({ name: "Cookie" }), choiceGroup({ name: " cookie " })])),
    ).toEqual({ "groups.1.name": "ชื่อกลุ่มซ้ำกัน" })
  })
})

describe("กฎของแต่ละกลุ่ม", () => {
  const errorsOfGroup = (group: ReturnType<typeof choiceGroup>) =>
    errorsOf(setValues([fixedItem(), fixedItem(), group]))

  it("ของตายตัวที่ยังไม่เลือกสินค้า", () => {
    expect(errorsOfGroup(fixedItem({ options: [] }))).toEqual({
      "groups.2.options": "กรุณาเลือกสินค้า",
    })
  })

  it("กลุ่มให้เลือกที่มีตัวเลือกเดียวบอกให้ใช้ของตายตัวแทน", () => {
    expect(errorsOfGroup(choiceGroup({ options: optionList(1) }))).toEqual({
      "groups.2.options": 'ต้องมีอย่างน้อย 2 ตัวเลือก ถ้ามีอย่างเดียวให้ใช้ "เพิ่มของตายตัว"',
    })
  })

  it.each(["", "0", "100"])("จำนวน %j ใช้ไม่ได้", (pickCount) => {
    expect(errorsOfGroup(choiceGroup({ pickCount }))).toEqual({
      "groups.2.pickCount": "กรอกจำนวน 1–99 ชิ้น",
    })
  })

  it.each([
    ["0", "ต้องซ้ำได้อย่างน้อย 1 ชิ้น"],
    ["7", "ต้องไม่เกินจำนวนที่ต้องเลือก"],
    ["1", "ตัวเลือกไม่พอให้เลือกครบ 6 ชิ้น ต้องมีอย่างน้อย 6 ตัวเลือก ตอนนี้มี 3"],
  ])("ซ้ำได้ %s ชิ้น", (maxPerOption, message) => {
    expect(errorsOfGroup(choiceGroup({ maxPerOption }))).toEqual({
      "groups.2.maxPerOption": message,
    })
  })

  it("ไม่ให้ซ้ำแต่ตัวเลือกไม่พอ", () => {
    expect(errorsOfGroup(choiceGroup({ canRepeat: false }))).toEqual({
      "groups.2.maxPerOption": "ตัวเลือกไม่พอให้เลือกครบ 6 ชิ้น ต้องมีอย่างน้อย 6 ตัวเลือก ตอนนี้มี 3",
    })
  })

  it("เลือก 1 ชิ้นไม่ตรวจเรื่องซ้ำ เพราะช่องถูกซ่อน", () => {
    expect(errorsOfGroup(choiceGroup({ pickCount: "1", maxPerOption: "5" }))).toEqual({})
  })

  it("ตัวเริ่มต้นรวมไม่ครบ หรือเกินที่ซ้ำได้", () => {
    expect(errorsOfGroup(choiceGroup({ options: withDefaults(["4", "", ""]) }))).toEqual({
      "groups.2.options": "จำนวนเริ่มต้นรวมต้องเท่ากับ 6 ชิ้น หรือเว้นว่างทั้งหมด ตอนนี้รวม 4",
    })
    expect(
      errorsOfGroup(choiceGroup({ maxPerOption: "3", options: withDefaults(["4", "2", ""]) })),
    ).toEqual({ "groups.2.options.0.defaultQuantity": "ไม่เกิน 3 ชิ้น" })
  })

  it("ราคาที่บวกผิดรูปแบบ และสินค้าซ้ำในกลุ่ม", () => {
    const options = [
      optionValues(),
      optionValues({ extraPrice: "1.234" }),
      optionValues({ skuId: "sku-2" }),
    ]
    expect(errorsOfGroup(choiceGroup({ options }))).toEqual({
      "groups.2.options.1.extraPrice": "รูปแบบราคาไม่ถูกต้อง",
      "groups.2.options.1.skuId": "สินค้าซ้ำในกลุ่ม",
    })
  })

  it("สินค้าที่ลบแล้วต้องเอาออกก่อนบันทึก", () => {
    const deleted = optionValues({ productName: "ชา", unavailableReason: "DELETED" })
    expect(errorsOfGroup(fixedItem({ options: [deleted] }))).toEqual({
      "groups.2.options.0.skuId": '"ชา" ถูกลบแล้ว กรุณาเอาออกจากเซ็ต',
    })
  })
})
