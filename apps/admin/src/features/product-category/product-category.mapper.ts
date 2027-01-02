import type { ProductCategoryFormValues } from "./product-category.schema"
import type { ProductCategoryType } from "./product-category.types"

export const toFormValues = (
  category: ProductCategoryType.ProductCategory,
): ProductCategoryFormValues => ({
  name: category.name,
  slug: category.slug ?? "",
  slugEdited: false,
  status: category.status,
  image: category.image,
  parent: category.parent && { value: category.parent.id, label: category.parent.name },
  updatedAt: category.updatedAt,
})

export const toCategoryOption = ({ value, label, status }: ProductCategoryType.CategoryOption) => ({
  value,
  label,
  description: status === "INACTIVE" ? "ปิดใช้งาน" : undefined,
})

export const toPayload = (
  values: ProductCategoryFormValues,
): ProductCategoryType.ProductCategoryForm => ({
  name: values.name,
  slug: values.slug,
  status: values.status,
  parentId: values.parent?.value ?? null,
  imagePath: values.image?.path ?? null,
  ...(values.updatedAt && { updatedAt: values.updatedAt }),
})
