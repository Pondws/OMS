import { createFormControl } from "react-hook-form"
import { expect, it } from "vitest"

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
const setup = async (values: Partial<ProductFormValues> = {}) => {
  const saved = { ...DEFAULT_VALUES, ...values }
  const form = createFormControl<ProductFormValues>({ defaultValues: saved })
  // ก่อนพิมพ์ครั้งแรก getValues คืนค่าเริ่มต้นเสมอ
  await form.register("name").onChange({ type: "change", target: { name: "name", value: "เค้ก" } })
  const actions = productAttributes({
    ...form,
    savedSkus: saved.skus.filter((s) => s.id),
    savedImageGroups: saved.imageGroups,
  })
  return { form, actions }
}

const size = attribute("size", ["s", "m"])

it("สร้างแถว SKU ใหม่แล้ว error ของแถวเดิมไม่ค้าง", async () => {
  const { form, actions } = await setup({ attributes: [{ ...size, selectedOptionIds: [] }] })
  form.setError("skus.0.sku", { message: "กรอกรหัส SKU" })
  form.setError("name", { message: "กรุณากรอกชื่อสินค้า" })

  actions.toggleValue(0, "s")

  expect(form.getValues("skus.0.sku")).toBe("S")
  expect(form.getFieldState("skus.0.sku").error).toBeUndefined()
  expect(form.getFieldState("name").error).toBeDefined()
})
