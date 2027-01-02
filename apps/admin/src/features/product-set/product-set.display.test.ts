import { describe, expect, it } from "vitest"

import { getBlockerTexts, getContents, getSaving } from "./product-set.display"
import { PRODUCT_SET } from "./product-set.fixtures"

it("แยกของตายตัวกับกลุ่มให้เลือก ตามลำดับเดิม", () => {
  expect(getContents(PRODUCT_SET)).toEqual([
    { id: "g1", text: "เค้กวานิลลา 1 ชิ้น", isChoice: false },
    { id: "g2", text: "เครื่องดื่ม เลือก 1 ชิ้นจาก 2 แบบ", isChoice: true },
    { id: "g3", text: "คุกกี้ เลือก 6 ชิ้นจาก 2 แบบ", isChoice: true },
  ])
})

describe("getSaving", () => {
  const saving = (minSaving: string | null, groups = PRODUCT_SET.groups) =>
    getSaving(
      minSaving,
      groups.some(({ options }) => options.length > 1),
    )

  it("ถูกกว่าทุกแบบ", () => {
    expect(saving("20.50")).toEqual({ text: "ประหยัดอย่างน้อย ฿20.50", isWarning: false })
  })

  it("บางแบบแพงกว่าซื้อแยกต้องเตือน", () => {
    expect(saving("-30.00")).toEqual({
      text: "บางแบบแพงกว่าซื้อแยก สูงสุด ฿30",
      isWarning: true,
    })
    expect(saving("-30.00", PRODUCT_SET.groups.slice(0, 1))).toEqual({
      text: "แพงกว่าซื้อแยก ฿30",
      isWarning: true,
    })
  })

  it("เท่ากับซื้อแยก", () => {
    expect(saving("0.00")?.text).toBe("บางแบบราคาเท่ากับซื้อแยก")
    expect(saving("0.00", PRODUCT_SET.groups.slice(0, 1))?.text).toBe("ราคาเท่ากับซื้อแยก")
  })

  it("คิดไม่ได้ไม่แสดง", () => {
    expect(saving(null)).toBeNull()
  })
})

describe("getBlockerTexts", () => {
  it("บอกชื่อของที่ทำให้ขายไม่ได้และเหตุผล", () => {
    const blockers = [
      {
        groupId: "g1",
        groupName: null,
        options: [
          {
            skuId: "cake",
            productName: "เค้กวานิลลา",
            variantLabel: "2 ปอนด์",
            reason: "INACTIVE" as const,
          },
        ],
      },
      {
        groupId: "g2",
        groupName: "เครื่องดื่ม",
        options: [
          { skuId: "tea", productName: "ชา", variantLabel: null, reason: "DELETED" as const },
          { skuId: "cocoa", productName: "โกโก้", variantLabel: null, reason: "INACTIVE" as const },
        ],
      },
    ]
    expect(getBlockerTexts(blockers)).toEqual([
      "เค้กวานิลลา · 2 ปอนด์ (ปิดขาย)",
      "เครื่องดื่ม เลือกไม่ครบ: ชา (ลบแล้ว), โกโก้ (ปิดขาย)",
    ])
  })

  it("ของเยอะแสดง 3 อย่างแรกแล้วบอกจำนวนที่เหลือ", () => {
    const options = Array.from({ length: 5 }, (_, index) => ({
      skuId: `s${index}`,
      productName: `รส ${index + 1}`,
      variantLabel: null,
      reason: "INACTIVE" as const,
    }))
    expect(getBlockerTexts([{ groupId: "g", groupName: "คุกกี้", options }])).toEqual([
      "คุกกี้ เลือกไม่ครบ: รส 1 (ปิดขาย), รส 2 (ปิดขาย), รส 3 (ปิดขาย) และอีก 2 รายการ",
    ])
  })
})
