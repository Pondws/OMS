import { createCrudApi } from "@/lib/create-crud-api"

import { ProductCategoryType } from "./product-category.types"

export const productCategoryApi = createCrudApi<
  ProductCategoryType.ProductCategory,
  ProductCategoryType.ProductCategoryForm
>("/product-categories")
