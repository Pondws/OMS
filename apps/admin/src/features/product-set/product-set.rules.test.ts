import { describe, expect, it } from "vitest"

import { choiceGroup, fixedItem, optionList, optionValues, setValues } from "./product-set.fixtures"
import { canFill, getDefaults, getPriceSummary, getSingleDefault } from "./product-set.rules"

const priced = (prices: [price: string, extraPrice?: string][]) =>
  prices.map(([price, extraPrice = ""], index) =>
    optionValues({ skuId: `sku-${index}`, price, extraPrice }),
  )

describe("canFill", () => {
  it.each([
    [6, null, 1, true],
    [6, 1, 6, true],
    [6, 1, 5, false],
    [6, 2, 3, true],
    [5, 2, 2, false],
    [1, null, 0, false],
  ])("เลือก %i ซ้ำได้ %s มี %i ตัวเลือก", (pickCount, maxPerOption, count, expected) => {
    expect(canFill({ pickCount, maxPerOption }, count)).toBe(expected)
  })
})

// ตัวเลขชุดเดียวกับ product-set.test.ts ของ API
describe("ประหยัดอย่างน้อยและราคาสูงสุด ตรงกับ API", () => {
  it("ซ้ำได้ไม่จำกัดใช้ตัวเดียวที่แย่ที่สุดทุกชิ้น", () => {
    const cake = fixedItem({ options: [optionValues({ price: "350.00" })] })
    const cookies = choiceGroup({ options: priced([["40.00"], ["55.50", "10.25"]]) })
    expect(getPriceSummary(setValues([cake, cookies], { price: "500" }))).toMatchObject({
      minSaving: BigInt(9000),
      maxPrice: BigInt(56150),
    })
  })

  it("จำกัดการซ้ำใช้ตัวที่แย่ที่สุดเท่าที่ซ้ำได้ แล้วต่อด้วยตัวถัดไป", () => {
    const group = choiceGroup({
      pickCount: "5",
      maxPerOption: "2",
      options: priced([["40.00", "5"], ["50.00", "20"], ["60.00"]]),
    })
    expect(getPriceSummary(setValues([group], { price: "100" }))).toMatchObject({
      minSaving: BigInt(9000),
      maxPrice: BigInt(15000),
    })
  })

  it("แพงกว่าซื้อแยกเป็นค่าติดลบ ไม่นับตัวที่ลบแล้วแต่ยังนับตัวที่ปิดขาย", () => {
    const options = priced([["10.00"], ["30.00", "7"], ["20.00"]])
    const summaryOf = () =>
      getPriceSummary(setValues([choiceGroup({ pickCount: "2", options })], { price: "50" }))
    expect(summaryOf()).toMatchObject({ minSaving: BigInt(-3000), maxPrice: BigInt(6400) })

    options[0].unavailableReason = "DELETED"
    options[2].unavailableReason = "INACTIVE"
    expect(summaryOf()).toMatchObject({ minSaving: BigInt(-1000), maxPrice: BigInt(6400) })
  })

  it("ไม่ปัดสตางค์เมื่อจำนวนเงินเกินที่ number เก็บได้แม่นยำ", () => {
    const group = fixedItem({ pickCount: "99", options: priced([["9999999999.99"]]) })
    expect(getPriceSummary(setValues([group], { price: "0.01" })).minSaving).toBe(
      BigInt("98999999999900"),
    )
  })
})

describe("ราคาซื้อแยก", () => {
  it("เป็นช่วงจากแบบที่ถูกที่สุดถึงแพงที่สุด โดยไม่รวมราคาที่บวก", () => {
    const cookies = choiceGroup({
      canRepeat: false,
      pickCount: "2",
      options: priced([["40.00", "5"], ["50.00"], ["60.00"]]),
    })
    expect(getPriceSummary(setValues([fixedItem(), cookies]))).toMatchObject({
      minSeparate: BigInt(44000),
      maxSeparate: BigInt(46000),
    })
  })

  it("ยังบอกได้แม้ยังไม่กรอกราคาเซ็ต เพื่อใช้ตั้งราคา", () => {
    expect(getPriceSummary(setValues([fixedItem()], { price: "" }))).toEqual({
      minSeparate: BigInt(35000),
      maxSeparate: BigInt(35000),
      minSaving: null,
      maxPrice: null,
    })
  })

  it.each([
    ["ยังไม่มีของ", []],
    ["กลุ่มยังว่าง", [choiceGroup({ options: [] })]],
    ["ยังไม่กรอกจำนวน", [fixedItem({ pickCount: "" })]],
    ["ตัวเลือกไม่พอ", [choiceGroup({ canRepeat: false })]],
  ])("คิดไม่ได้เมื่อ%s", (_name, groups) => {
    expect(getPriceSummary(setValues(groups))).toEqual({
      minSeparate: null,
      maxSeparate: null,
      minSaving: null,
      maxPrice: null,
    })
  })
})

describe("ตัวเริ่มต้น", () => {
  const withDefaults = (pickCount: string, ...quantities: string[]) =>
    choiceGroup({
      pickCount,
      options: optionList(quantities.length).map((option, index) => ({
        ...option,
        defaultQuantity: quantities[index],
      })),
    })

  it("เลือก 1 ชิ้นใช้ตัวที่ตั้งไว้ตัวเดียว", () => {
    expect(getSingleDefault(withDefaults("1", "", "1", "0"))).toBe(1)
    expect(getDefaults(withDefaults("1", "", "1", "0"))).toEqual([0, 1, 0])
  })

  it("ลดจากหลายชิ้นเหลือ 1 ชิ้น จำนวนเดิมไม่มีความหมายแล้ว จึงถือว่ายังไม่ตั้ง", () => {
    expect(getSingleDefault(withDefaults("1", "4", "2"))).toBe(-1)
    expect(getDefaults(withDefaults("1", "4", "2"))).toEqual([0, 0])
  })

  it("เลือกหลายชิ้นใช้จำนวนที่กรอก ช่องว่างคือ 0", () => {
    expect(getDefaults(withDefaults("6", "4", "", "2"))).toEqual([4, 0, 2])
  })
})
