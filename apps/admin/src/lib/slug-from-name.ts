import type { Path, PathValue, UseFormReturn } from "react-hook-form"

import { slugify } from "./slug"

type SlugFields = { name: string; slug: string; slugEdited: boolean }

/**
 * slug ตามชื่อจนกว่าผู้ใช้จะแก้เอง ล้างช่องแล้วกลับมาตามชื่อ
 * จดการแก้ไว้ใน slugEdited เพราะ isDirty ของ slug เปลี่ยนเองได้เมื่อช่องอื่นกลับไปเป็นค่าเริ่มต้น
 */
export const slugFromName = <TForm extends SlugFields>({
  getValues,
  setValue,
}: Pick<UseFormReturn<TForm>, "getValues" | "setValue">) => {
  const set = <TName extends keyof SlugFields>(
    name: TName,
    value: SlugFields[TName],
    options?: { shouldValidate: boolean },
  ) => setValue(name as string as Path<TForm>, value as PathValue<TForm, Path<TForm>>, options)

  return {
    onNameChange: (name: string, shouldValidate = false) => {
      if (!getValues("slugEdited" as Path<TForm>)) set("slug", slugify(name), { shouldValidate })
    },
    onSlugChange: (slug: string) => set("slugEdited", slug !== ""),
  }
}
