import type { UseFormReturn } from "react-hook-form"

import { slugify } from "@/lib/slug"

import type { ProductCategoryFormValues } from "./product-category.schema"

type Form = Pick<UseFormReturn<ProductCategoryFormValues>, "getValues" | "setValue">

/**
 * slug ตามชื่อจนกว่าผู้ใช้จะแก้เอง ล้างช่องแล้วกลับมาตามชื่อ
 * จดการแก้ไว้ใน slugEdited เพราะ isDirty ของ slug เปลี่ยนเองได้เมื่อช่องอื่นกลับไปเป็นค่าเริ่มต้น
 */
export const slugFromName = ({ getValues, setValue }: Form) => ({
  onNameChange: (name: string, shouldValidate = false) => {
    if (!getValues("slugEdited")) setValue("slug", slugify(name), { shouldValidate })
  },
  onSlugChange: (slug: string) => setValue("slugEdited", slug !== ""),
})
