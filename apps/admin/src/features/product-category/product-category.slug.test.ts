import { createFormControl } from "react-hook-form"
import { describe, expect, it } from "vitest"

import type { ProductCategoryFormValues } from "./product-category.schema"
import { slugFromName } from "./product-category.slug"

const createForm = () => {
  const form = createFormControl<ProductCategoryFormValues>({
    defaultValues: {
      name: "",
      slug: "",
      slugEdited: false,
      status: "ACTIVE",
      image: null,
      parent: null,
    },
  })
  // ฟอร์มจริงอ่าน isDirty จึงต้อง subscribe ให้ react-hook-form คำนวณเหมือนกัน
  form.subscribe({ formState: { isDirty: true, dirtyFields: true }, callback: () => {} })

  const { onNameChange, onSlugChange } = slugFromName(form)
  // register ใหม่ทุกครั้งเหมือนตอน render เพราะ reset() ล้างช่องที่ register ไว้
  const registerAll = () => ({
    name: form.register("name", { onChange: (e) => onNameChange(e.target.value) }),
    slug: form.register("slug", { onChange: (e) => onSlugChange(e.target.value) }),
    status: form.register("status"),
    image: form.register("image"),
  })
  const change = (name: keyof ReturnType<typeof registerAll>, value: unknown) =>
    registerAll()[name].onChange({ type: "change", target: { name, value } })

  return { form, change, slug: () => form.getValues("slug") }
}

const image = { path: "product-categories/a.webp", url: "https://x.test/a.webp" }

describe("slugFromName", () => {
  it.each([
    ["อัปโหลดรูปแล้วเอาออก", "image", image, null],
    ["ปิดแล้วเปิดใช้งาน", "status", "INACTIVE", "ACTIVE"],
  ] as const)("%s แล้ว slug ยังตามชื่อ", async (_label, field, value, initial) => {
    const { change, slug } = createForm()
    await change("name", "Cake")
    expect(slug()).toBe("cake")

    await change(field, value)
    await change(field, initial)
    await change("name", "Bread")

    expect(slug()).toBe("bread")
  })

  it("แก้ slug เองแล้วไม่ตามชื่อ จนกว่าจะล้างช่อง", async () => {
    const { change, slug } = createForm()
    await change("name", "Cake")
    await change("slug", "my-cake")
    await change("name", "Bread")
    expect(slug()).toBe("my-cake")

    await change("slug", "")
    await change("name", "Cookies")
    expect(slug()).toBe("cookies")
  })

  it("reset ฟอร์มแล้วกลับมาตามชื่อ", async () => {
    const { form, change, slug } = createForm()
    await change("slug", "my-cake")
    form.reset()

    await change("name", "Bread")
    expect(slug()).toBe("bread")
  })
})
