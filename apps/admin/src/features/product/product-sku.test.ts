import { describe, expect, it } from "vitest"

import {
  buildImageGroups,
  buildSkus,
  canSelectOption,
  getRemovedSkus,
  mergeAttributes,
  removeSkusTitle,
  toggleAllOptions,
  toggleOption,
  toggleShowImage,
} from "./product-sku"
import type { ProductAttribute, SkuRow } from "./product.schema"

const NAMES: Record<string, string> = {
  red: "Red",
  blue: "Blue",
  s: "S",
  m: "M",
  big: "Extra Large",
}

const attribute = (
  attributeId: string,
  optionIds: string[],
  selectedOptionIds = optionIds,
  showImage = false,
): ProductAttribute => ({
  attributeId,
  name: attributeId,
  status: "ACTIVE",
  options: optionIds.map((id) => ({ id, name: NAMES[id] ?? id, code: null, colorHex: null })),
  selectedOptionIds,
  showImage,
})

const sku = (optionIds: string[], rest: Partial<SkuRow> = {}): SkuRow => ({
  optionIds,
  sku: optionIds.join("-"),
  skuEdited: false,
  price: "",
  compareAtPrice: "",
  stock: 0,
  weightGrams: null,
  status: "ACTIVE",
  ...rest,
})

const color = attribute("color", ["red", "blue"])
const size = attribute("size", ["s", "m"])

describe("buildSkus", () => {
  it("ไม่มีตัวเลือกได้ SKU เดียว และใช้แถวเดิม", () => {
    const current = sku([], { sku: "CAKE", skuEdited: true, price: "100", stock: 3 })
    expect(buildSkus([], [current])).toEqual([current])
  })

  it("สร้างทุกชุดค่าตามลำดับตัวเลือก", () => {
    const result = buildSkus([color, size], [])
    expect(result.map((s) => s.optionIds)).toEqual([
      ["red", "s"],
      ["red", "m"],
      ["blue", "s"],
      ["blue", "m"],
    ])
    expect(result[0]).toEqual(sku(["red", "s"], { sku: "RED-S" }))
  })

  it("ข้ามตัวเลือกที่ยังไม่ได้เลือกค่า และค่าที่ไม่ได้เลือก", () => {
    const result = buildSkus(
      [attribute("color", ["red", "blue"], ["blue"]), attribute("size", ["s", "m"], [])],
      [],
    )
    expect(result.map((s) => s.optionIds)).toEqual([["blue"]])
  })

  it("รหัส SKU แทนช่องว่างด้วย - และยาวไม่เกิน 64 ตัว", () => {
    expect(buildSkus([attribute("size", ["big"])], [])[0].sku).toBe("EXTRA-LARGE")
    expect(buildSkus([attribute("size", ["x".repeat(80)])], [])[0].sku).toHaveLength(64)
  })

  it("สลับลำดับตัวเลือกแล้วยังได้ข้อมูลแถวเดิม", () => {
    const current = buildSkus([color, size], []).map((s, i) => ({
      ...s,
      id: `id-${i}`,
      price: `${i + 1}00`,
      stock: i,
    }))
    const result = buildSkus([size, color], current)

    expect(result.map((s) => s.optionIds)).toEqual([
      ["s", "red"],
      ["s", "blue"],
      ["m", "red"],
      ["m", "blue"],
    ])
    expect(result.map((s) => s.id)).toEqual(["id-0", "id-2", "id-1", "id-3"])
    expect(result.map((s) => s.stock)).toEqual([0, 2, 1, 3])
  })

  it("เพิ่มคุณลักษณะ: คัดลอกราคาและการตั้งค่า แต่ id และสต็อกไม่ตามไป", () => {
    const template = {
      price: "100",
      compareAtPrice: "150",
      weightGrams: 500,
      status: "INACTIVE" as const,
    }
    const red = sku(["red"], { ...template, id: "id-red", stock: 7 })

    expect(buildSkus([attribute("color", ["red"]), size], [red], [red])).toEqual([
      sku(["red", "s"], { ...template, sku: "RED-S" }),
      sku(["red", "m"], { ...template, sku: "RED-M" }),
    ])
  })

  it("เอาคุณลักษณะออก: คัดลอกราคาจากแถวแรกที่เกี่ยวข้อง แต่ id และสต็อกไม่ตามไป", () => {
    const current = [
      sku(["red", "s"], { id: "id-1", price: "100", stock: 1 }),
      sku(["red", "m"], { id: "id-2", price: "200", stock: 2 }),
      sku(["blue", "s"], { id: "id-3", price: "300", stock: 3 }),
    ]
    expect(buildSkus([color], current, current)).toEqual([
      sku(["red"], { sku: "RED", price: "100" }),
      sku(["blue"], { sku: "BLUE", price: "300" }),
    ])
  })

  it("เอาตัวเลือกออกแล้วติ๊กกลับ ได้แถวที่โหลดมาคืน ส่วนแถวอื่นเก็บค่าที่กำลังพิมพ์", () => {
    const red = sku(["red"], { id: "id-red", sku: "MY-RED", price: "100", stock: 7 })
    const blue = sku(["blue"], { id: "id-blue", sku: "MY-BLUE", price: "200", stock: 2 })
    const saved = [red, blue]
    const editedBlue = { ...blue, price: "222" }

    const removed = buildSkus(
      [attribute("color", ["red", "blue"], ["blue"])],
      [{ ...red, price: "111" }, editedBlue],
      saved,
    )
    expect(removed).toEqual([editedBlue])
    expect(buildSkus([color], removed, saved)).toEqual([red, editedBlue])
  })

  it("เพิ่มคุณลักษณะแล้วเอาออกก่อนบันทึก ได้แถวที่โหลดมาคืน", () => {
    const saved = [sku(["s", "red"], { id: "id-1", sku: "A", price: "100", stock: 3 })]
    const small = attribute("size", ["s"])
    const red = attribute("color", ["red"])
    const added = buildSkus([small, red, attribute("flavor", ["vanilla"])], saved, saved)
    expect(added[0].id).toBeUndefined()

    expect(buildSkus([red, small], added, saved)).toEqual([
      { ...saved[0], optionIds: ["red", "s"] },
    ])
  })

  it("รหัสที่เสนอไม่ซ้ำกับแถวที่โหลดมา เพราะ API ไม่ให้ใช้รหัสของ SKU ที่ถูกลบ", () => {
    const saved = [
      sku(["old-s"], { id: "id-1", sku: "s" }),
      sku(["old-m"], { id: "id-2", sku: "S-2" }),
      sku(["old-l"], { id: "id-3", sku: "X".repeat(64) }),
    ]
    const next = attribute("size", ["s", "m", "x".repeat(80)])
    expect(buildSkus([next], [], saved).map((s) => s.sku)).toEqual([
      "S-3",
      "M",
      `${"X".repeat(62)}-2`,
    ])
  })

  it("เพิ่มค่าใหม่ในตัวเลือกเดิม: แถวเดิมไม่เปลี่ยน แถวใหม่ว่าง", () => {
    const red = sku(["red"], { id: "id-red", sku: "MY-RED", price: "100", stock: 7 })
    expect(buildSkus([color], [red])).toEqual([red, sku(["blue"], { sku: "BLUE" })])
  })
})

describe("getRemovedSkus", () => {
  const saved = [
    sku(["red"], { id: "id-red", stock: 7 }),
    sku(["blue"], { id: "id-blue", stock: 0 }),
  ]

  it("ได้เฉพาะ SKU เดิมที่ไม่อยู่ในฟอร์มแล้ว", () => {
    expect(getRemovedSkus(saved, [{ ...saved[1], sku: "NEW" }, sku(["green"])])).toEqual([saved[0]])
    expect(getRemovedSkus(saved, saved)).toEqual([])
  })

  it("หัวข้อกล่องยืนยันบอกจำนวนและสต็อกที่เหลือ", () => {
    expect(removeSkusTitle(saved)).toBe("ลบ SKU 2 รายการ มีสต็อกเหลือรวม 7 ชิ้น")
    expect(removeSkusTitle([saved[1]])).toBe("ลบ SKU 1 รายการ ไม่มีสต็อกเหลือ")
  })
})

describe("buildImageGroups", () => {
  const image = { path: "products/a.webp", url: "https://example.com/a.webp" }
  const withImage = (a: ProductAttribute) => ({ ...a, showImage: true })

  it("ไม่มีตัวเลือกที่ใช้รูปได้ผลเป็นว่าง", () => {
    expect(buildImageGroups([color, size], [])).toEqual([])
    expect(buildImageGroups([withImage(attribute("color", ["red"], []))], [])).toEqual([])
  })

  it("สร้างกลุ่มเฉพาะตัวเลือกที่ใช้รูป และเก็บรูปเดิมไว้", () => {
    const current = [{ optionIds: ["blue"], images: [image] }]
    expect(buildImageGroups([withImage(color), size], current)).toEqual([
      { optionIds: ["red"], images: [] },
      { optionIds: ["blue"], images: [image] },
    ])
  })

  it("สลับลำดับตัวเลือกแล้วรูปเดิมไม่หาย", () => {
    const current = [{ optionIds: ["red", "s"], images: [image] }]
    const result = buildImageGroups([withImage(size), withImage(color)], current)
    expect(result.find((g) => g.images.length > 0)?.optionIds).toEqual(["red", "s"])
    expect(result).toHaveLength(4)
  })

  it("เอาตัวเลือกออกแล้วติ๊กกลับ ได้รูปที่โหลดมาคืน", () => {
    const red = { optionIds: ["red"], images: [] }
    const blue = { optionIds: ["blue"], images: [image] }
    expect(buildImageGroups([withImage(color)], [red], [red, blue])).toEqual([red, blue])
  })
})

describe("canSelectOption", () => {
  it("คุณลักษณะที่ปิดแล้วเลือกได้เฉพาะตัวเลือกที่สินค้าใช้อยู่", () => {
    const saved = new Set(["red"])
    const inactive = { ...color, status: "INACTIVE" as const }
    expect(["red", "blue"].map((id) => canSelectOption(inactive, id, saved))).toEqual([true, false])
    expect(["red", "blue"].map((id) => canSelectOption(color, id, saved))).toEqual([true, true])
  })
})

describe("mergeAttributes", () => {
  it("ตัวเลือกเดิมเก็บค่าที่เลือกและการใช้รูปไว้ ตัวใหม่เริ่มจากยังไม่เลือกค่า", () => {
    const current = [attribute("color", ["red", "blue"], ["blue"], true)]
    const result = mergeAttributes(
      [
        { value: "size", label: "size", data: { options: size.options } },
        { value: "color", label: "ชื่อใหม่", data: { options: [] } },
      ],
      current,
    )
    expect(result).toEqual([attribute("size", ["s", "m"], []), current[0]])
  })

  it("เพิ่มตัวเลือกที่โหลดมากลับ ใช้การตั้งค่ารูปเดิม แต่ยังไม่เลือกค่า", () => {
    const saved = [attribute("color", ["red", "blue"], ["red"], true)]
    const selected = [{ value: "color", label: "color", data: { options: color.options } }]
    expect(mergeAttributes(selected, [], saved)).toEqual([
      attribute("color", ["red", "blue"], [], true),
    ])
  })

  it("เอาตัวเลือกที่ไม่ได้เลือกแล้วออก และรับตัวเลือกที่ไม่มีข้อมูลค่าได้", () => {
    expect(mergeAttributes([{ value: "new", label: "new" }], [color])).toEqual([
      attribute("new", []),
    ])
  })
})

describe("toggleOption", () => {
  it("เพิ่มค่าโดยเรียงตาม options ไม่ใช่ลำดับที่กด", () => {
    const result = toggleOption([attribute("color", ["red", "blue"], ["blue"]), size], 0, "red")
    expect(result).toEqual([color, size])
  })

  it("กดค่าที่เลือกอยู่แล้วเป็นการเอาออก", () => {
    expect(toggleOption([color, size], 1, "s")[1].selectedOptionIds).toEqual(["m"])
  })
})

describe("toggleAllOptions", () => {
  it("เลือกหรือล้างทุกค่าเฉพาะตัวเลือกที่ระบุ", () => {
    const cleared = attribute("color", ["red", "blue"], [])
    expect(toggleAllOptions([color, size], 0, false)).toEqual([cleared, size])
    expect(toggleAllOptions([cleared, size], 0, true)).toEqual([color, size])
  })

  it("เลือกทั้งหมดข้ามตัวเลือกที่เลือกไม่ได้", () => {
    const [result] = toggleAllOptions([color], 0, true, (_attribute, id) => id === "blue")
    expect(result.selectedOptionIds).toEqual(["blue"])
  })
})

describe("toggleShowImage", () => {
  it("สลับการใช้รูปเฉพาะตัวเลือกที่ระบุ", () => {
    const result = toggleShowImage([color, size], 1)
    expect(result.map((a) => a.showImage)).toEqual([false, true])
    expect(toggleShowImage(result, 1)).toEqual([color, size])
  })
})
