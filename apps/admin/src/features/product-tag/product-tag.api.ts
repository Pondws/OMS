import { createCrudApi } from "@/lib/create-crud-api"

import { ProductTagType } from "./product-tag.types"

export const productTagApi = createCrudApi<
  ProductTagType.ProductTag,
  ProductTagType.ProductTagForm
>("/product-tags")
