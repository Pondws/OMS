import { createFormControl } from "react-hook-form"
import { expect, it } from "vitest"

import { slugFromName } from "@/lib/slug-from-name"

import { DEFAULT_VALUES } from "./product.const"
import type { ProductFormValues } from "./product.schema"

const createForm = () => {
  const form = createFormControl<ProductFormValues>({ defaultValues: DEFAULT_VALUES })
  // ฟอร์มจริงอ่าน isDirty จึงต้อง subscribe ให้ react-hook-form คำนวณเหมือนกัน
  form.subscribe({ formState: { isDirty: true, dirtyFields: true }, callback: () => {} })

  const { onNameChange, onSlugChange } = slugFromName(form)
  const fields = {
    name: form.register("name", { onChange: (e) => onNameChange(e.target.value) }),
    slug: form.register("slug", { onChange: (e) => onSlugChange(e.target.value) }),
    status: form.register("status"),
  }
  const change = (name: keyof typeof fields, value: string) =>
    fields[name].onChange({ type: "change", target: { name, value } })

  return { change, slug: () => form.getValues("slug") }
}

it("ปิดแล้วเปิดสถานะ slug ยังตามชื่อ", async () => {
  const { change, slug } = createForm()
  await change("name", "Cake")
  expect(slug()).toBe("cake")

  await change("status", "INACTIVE")
  await change("status", "ACTIVE")
  await change("name", "Bread")
  expect(slug()).toBe("bread")
})

it("แก้ slug เองแล้วไม่ตามชื่อ จนกว่าจะล้างช่อง", async () => {
  const { change, slug } = createForm()
  await change("slug", "my-cake")
  await change("name", "Bread")
  expect(slug()).toBe("my-cake")

  await change("slug", "")
  await change("name", "Cookies")
  expect(slug()).toBe("cookies")
})
