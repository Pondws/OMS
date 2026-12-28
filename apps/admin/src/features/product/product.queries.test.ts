import { QueryClient } from "@tanstack/react-query"
import { expect, it } from "vitest"

import { PRODUCT_CATEGORY } from "@/features/product-category"
import { PRODUCT_TAG } from "@/features/product-tag"
import { VARIANT_ATTRIBUTE } from "@/features/variant-attribute"

import { invalidateProductCounts } from "./product.queries"

it.each([
  ["หมวดหมู่", PRODUCT_CATEGORY],
  ["แท็ก", PRODUCT_TAG],
  ["ตัวเลือกสินค้า", VARIANT_ATTRIBUTE],
])("ล้างรายการ%sทุกหน้า แต่ไม่แตะ detail", async (_name, { queryKey }) => {
  const queryClient = new QueryClient()
  const lists = [queryKey.list({ page: 1 }), queryKey.list({ page: 2 })]
  const detail = queryKey.detail("1")
  for (const key of [...lists, detail]) queryClient.setQueryData(key, {})

  await invalidateProductCounts(queryClient)

  for (const key of lists) expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
  expect(queryClient.getQueryState(detail)?.isInvalidated).toBe(false)
})
