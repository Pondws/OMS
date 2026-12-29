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
})

export const toPayload = (
  values: ProductCategoryFormValues,
): ProductCategoryType.ProductCategoryForm => ({
  name: values.name,
  slug: values.slug,
  status: values.status,
  imagePath: values.image?.path ?? null,
})
