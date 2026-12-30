import { createFormControl } from "react-hook-form"
import { afterEach, describe, expect, it, vi } from "vitest"

import { DEFAULT_VALUES } from "./product.const"
import type { ProductAttribute, ProductFormValues } from "./product.schema"
// ไม่ได้เรียก hook ของ React ข้างใน เทสต์จึงเรียกตรง ๆ ได้
import { useProductAttributes as productAttributes } from "./use-product-attributes"

const attribute = (attributeId: string, ids: string[], showImage = false): ProductAttribute => ({
  attributeId,
  name: attributeId,
  status: "ACTIVE",
  options: ids.map((id) => ({ id, name: id, code: null, colorHex: null })),
  selectedOptionIds: ids,
  showImage,
})
const pick = ({ attributeId, name, options }: ProductAttribute) => ({
  value: attributeId,
  label: name,
  data: { id: attributeId, name, options },
})
const setup = async (values: Partial<ProductFormValues> = {}) => {
  const saved = { ...DEFAULT_VALUES, ...values }
  const form = createFormControl<ProductFormValues>({ defaultValues: saved })
  // ก่อนพิมพ์ครั้งแรก getValues คืนค่าเริ่มต้นเสมอ
  await form.register("name").onChange({ type: "change", target: { name: "name", value: "เค้ก" } })
  const actions = productAttributes({
    ...form,
    savedSkus: saved.skus.filter((s) => s.id),
    savedAttributes: saved.attributes,
    savedImageGroups: saved.imageGroups,
  })
  return { form, actions }
}

const size = attribute("size", ["s", "m"])
const color = attribute("color", ["red"], true)
const image = (path: string) => ({ path, url: `https://example.com/${path}` })
const savedGroups = [{ optionIds: ["red"], images: [image("red.webp")] }]

afterEach(() => vi.unstubAllGlobals())

it("สร้างแถว SKU ใหม่แล้ว error ของแถวเดิมไม่ค้าง", async () => {
  const { form, actions } = await setup({ attributes: [{ ...size, selectedOptionIds: [] }] })
  form.setError("skus.0.sku", { message: "กรอกรหัส SKU" })
  form.setError("name", { message: "กรุณากรอกชื่อสินค้า" })

  actions.toggleValue(0, "s")

  expect(form.getValues("skus.0.sku")).toBe("S")
  expect(form.getFieldState("skus.0.sku").error).toBeUndefined()
  expect(form.getFieldState("name").error).toBeDefined()
})

describe("รูปตามตัวเลือกที่โหลดมา", () => {
  it("เอาคุณลักษณะออกแล้วเพิ่มกลับ ได้รูปเดิมคืน", async () => {
    const { form, actions } = await setup({ attributes: [color], imageGroups: savedGroups })
    actions.removeAttribute(0)
    expect(form.getValues("imageGroups")).toEqual([])

    actions.changeAttributes([pick(color)])
    actions.toggleValue(0, "red")

    expect(form.getValues("attributes")).toEqual([color])
    expect(form.getValues("imageGroups")).toEqual(savedGroups)
  })

  it("เลิกใช้รูปแล้วติ๊กกลับ ได้รูปเดิมคืน", async () => {
    vi.stubGlobal("window", { confirm: () => true })
    const { form, actions } = await setup({ attributes: [color], imageGroups: savedGroups })
    actions.toggleImageAttribute(0)
    expect(form.getValues("imageGroups")).toEqual([])

    actions.toggleImageAttribute(0)
    expect(form.getValues("imageGroups")).toEqual(savedGroups)
  })

  it("เพิ่มกลับหลังอัปโหลดรูปของคุณลักษณะอื่น รูปที่เพิ่งอัปโหลดไม่หาย", async () => {
    const { form, actions } = await setup({ attributes: [color], imageGroups: savedGroups })
    const uploaded = [{ optionIds: ["s"], images: [image("s.webp")] }]
    form.setValue("attributes", [{ ...size, selectedOptionIds: ["s"], showImage: true }])
    form.setValue("imageGroups", uploaded)

    actions.changeAttributes([pick(size), pick(color)])
    actions.toggleValue(1, "red")

    expect(form.getValues("imageGroups")).toEqual(uploaded)
  })
})
