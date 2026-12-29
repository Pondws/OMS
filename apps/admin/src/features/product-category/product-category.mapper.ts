import type { ProductCategoryFormValues } from "./product-category.schema"
import type { ProductCategoryType } from "./product-category.types"

export const toFormValues = (
  category: ProductCategoryType.ProductCategory,
): ProductCategoryFormValues => ({
  name: category.name,
  slug: category.slug ?? "",
  status: category.status,
  image: category.image,
})

export const toPayload = ({
  image,
  ...values
}: ProductCategoryFormValues): ProductCategoryType.ProductCategoryForm => ({
  ...values,
  imagePath: image?.path ?? null,
})
