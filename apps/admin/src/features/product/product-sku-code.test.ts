import { createFormControl } from "react-hook-form"
import { describe, expect, it } from "vitest"

import { buildSkus } from "./product-sku"
import { skuCodesFromPrefix, toSkuPrefix } from "./product-sku-code"
import { DEFAULT_VALUES } from "./product.const"
import type { ProductAttribute, ProductFormValues, SkuRow } from "./product.schema"

type Option = [id: string, name: string, code: string | null]

const attribute = (attributeId: string, options: Option[]): ProductAttribute => ({
  attributeId,
  name: attributeId,
  status: "ACTIVE",
  options: options.map(([id, name, code]) => ({ id, name, code, colorHex: null })),
  selectedOptionIds: options.map(([id]) => id),
  showImage: false,
})

const size = attribute("size", [
  ["1lb", "1 ปอนด์", "1LB"],
  ["2lb", "2 ปอนด์", "2LB"],
])
const flavor = attribute("flavor", [["van", "Vanilla", "VAN"]])
const uncoded = attribute("topping", [["nut", "Mixed Nut", null]])

const row = (optionIds: string[], rest: Partial<SkuRow> = {}): SkuRow => ({
  ...DEFAULT_VALUES.skus[0],
  optionIds,
  ...rest,
})
const codes = (skus: SkuRow[]) => skus.map((s) => s.sku)

describe("toSkuPrefix", () => {
  it.each([
    [" ck-str ", "CK-STR"],
    ["CK-", "CK"],
    ["-CK--STR-", "CK-STR"],
    ["ck str", "CK-STR"],
    ["เค้ก", ""],
    ["", ""],
    [`${"A".repeat(19)}-B`, "A".repeat(19)],
  ])("%j ได้ %j", (value, expected) => {
    expect(toSkuPrefix(value)).toBe(expected)
  })
})

describe("รหัสที่ buildSkus เสนอ", () => {
  it("รหัสนำหน้าตามด้วยรหัสตัวเลือกตามลำดับคุณลักษณะ ตัวที่ไม่มีรหัสใช้ชื่อแทน", () => {
    expect(codes(buildSkus([size, flavor], [], [], "ck-str"))).toEqual([
      "CK-STR-1LB-VAN",
      "CK-STR-2LB-VAN",
    ])
    expect(codes(buildSkus([flavor, uncoded], [], [], "CK"))).toEqual(["CK-VAN-MIXED-NUT"])
  })

  it("ไม่มีรหัสนำหน้าใช้แค่รหัสตัวเลือก", () => {
    expect(codes(buildSkus([size, flavor], []))).toEqual(["1LB-VAN", "2LB-VAN"])
  })

  it("ไม่มีตัวเลือกใช้รหัสนำหน้าอย่างเดียว ถ้าไม่มีทั้งคู่เป็นค่าว่าง", () => {
    expect(codes(buildSkus([], [row([])], [], "CK"))).toEqual(["CK"])
    expect(codes(buildSkus([], [row([])], []))).toEqual([""])
  })

  it("ไม่เกิน 64 ตัวและไม่ซ้ำกัน แม้ถูกตัดให้สั้น", () => {
    const long = attribute("size", [
      ["a", `${"X".repeat(80)}A`, null],
      ["b", `${"X".repeat(80)}B`, null],
    ])
    const saved = [row(["old"], { id: "id-1", sku: `CK-${"x".repeat(61)}` })]
    expect(codes(buildSkus([long], [], saved, "CK"))).toEqual([
      `CK-${"X".repeat(59)}-2`,
      `CK-${"X".repeat(59)}-3`,
    ])
  })

  it("ไม่ซ้ำกับรหัสที่ผู้ใช้พิมพ์ในแถวอื่น แม้แถวนั้นอยู่ทีหลัง", () => {
    const typed = row(["2lb"], { sku: " ck-1lb ", skuEdited: true })
    expect(codes(buildSkus([size], [typed], [], "CK"))).toEqual(["CK-1LB-2", " ck-1lb "])
  })

  it("เปลี่ยนลำดับคุณลักษณะแล้ว แถวที่ยังไม่แก้ได้รหัสตามลำดับใหม่", () => {
    const current = buildSkus([size, flavor], [], [], "CK")
    expect(codes(buildSkus([flavor, size], current, [], "CK"))).toEqual([
      "CK-VAN-1LB",
      "CK-VAN-2LB",
    ])
  })

  it("ติ๊กตัวเลือกที่บันทึกแล้วกลับมา ได้รหัสเดิม ส่วนตัวเลือกใหม่ใช้รหัสนำหน้า", () => {
    const saved = [row(["1lb"], { id: "id-1", sku: "OLD-1" })]
    expect(codes(buildSkus([size], [], saved, "NEW"))).toEqual(["OLD-1", "NEW-2LB"])
  })
})

describe("skuCodesFromPrefix", () => {
  const createForm = (values: Partial<ProductFormValues> = {}, saved: SkuRow[] = []) => {
    const form = createFormControl<ProductFormValues>({
      defaultValues: { ...DEFAULT_VALUES, ...values },
    })
    const { onPrefixChange, onSkuChange } = skuCodesFromPrefix(form)
    const prefix = form.register("skuPrefix", {
      onChange: (e) => onPrefixChange(e.target.value, saved),
    })

    const change = (field: typeof prefix, value: string) =>
      field.onChange({ type: "change", target: { name: field.name, value } })

    return {
      form,
      typePrefix: (value: string) => change(prefix, value),
      typeSku: (index: number, value: string) => {
        const field = form.register(`skus.${index}.sku`, {
          onChange: (e) => onSkuChange(index, e.target.value),
        })
        return change(field as unknown as typeof prefix, value)
      },
      codes: () => codes(form.getValues("skus")),
    }
  }
  const withSizes = () => ({ attributes: [size], skus: buildSkus([size], []) })

  it("รหัสตามรหัสนำหน้าทุกครั้งที่พิมพ์ และไม่มี -- ระหว่างพิมพ์", async () => {
    const { typePrefix, codes } = createForm(withSizes())
    await typePrefix("ck")
    expect(codes()).toEqual(["CK-1LB", "CK-2LB"])
    await typePrefix("ck-")
    expect(codes()).toEqual(["CK-1LB", "CK-2LB"])
    await typePrefix("ck-s")
    expect(codes()).toEqual(["CK-S-1LB", "CK-S-2LB"])
    await typePrefix("")
    expect(codes()).toEqual(["1LB", "2LB"])
  })

  it("ไม่แตะรหัสที่ผู้ใช้พิมพ์ แม้พิมพ์ตรงกับที่เสนอ และแม้เปลี่ยนตัวเลือกต่อ", async () => {
    const { form, typePrefix, typeSku, codes } = createForm(withSizes())
    await typeSku(0, "1LB")
    await typePrefix("CK")
    expect(codes()).toEqual(["1LB", "CK-2LB"])

    form.setValue("skus", buildSkus([size, attribute("x", [])], form.getValues("skus"), [], "CK"))
    await typePrefix("NEW")
    expect(codes()).toEqual(["1LB", "NEW-2LB"])
  })

  it("ล้างช่องรหัสแล้วกลับมาใช้รหัสที่เสนอ", async () => {
    const { typePrefix, typeSku, codes } = createForm(withSizes())
    await typeSku(0, "MINE")
    await typeSku(0, " ")
    await typePrefix("CK")
    expect(codes()).toEqual(["CK-1LB", "CK-2LB"])
  })

  it("สินค้าไม่มีตัวเลือก: ใช้รหัสนำหน้า และล้างรหัสนำหน้าแล้วกลับเป็นค่าว่าง", async () => {
    const { typePrefix, typeSku, codes } = createForm()
    await typePrefix("cake")
    expect(codes()).toEqual(["CAKE"])
    await typePrefix("")
    expect(codes()).toEqual([""])
    await typeSku(0, "MINE")
    await typePrefix("cake")
    expect(codes()).toEqual(["MINE"])
  })

  it("SKU ที่บันทึกแล้วไม่เปลี่ยน แม้ผู้ใช้แก้หรือล้างช่องรหัส", async () => {
    const saved = [row(["1lb"], { id: "id-1", sku: "OLD-1" })]
    const { form, typePrefix, typeSku, codes } = createForm(
      { attributes: [size], skus: buildSkus([size], saved, saved) },
      saved,
    )
    await typePrefix("CK")
    expect(codes()).toEqual(["OLD-1", "CK-2LB"])
    await typeSku(0, "")
    await typePrefix("NEW")
    expect(codes()).toEqual(["", "NEW-2LB"])
    // ไม่งั้นแก้แล้วพิมพ์กลับเป็นค่าเดิม ฟอร์มจะยังนับว่ามีการแก้ไข
    expect(form.getValues("skus.0.skuEdited")).toBe(false)
  })
})
