import { QueryClient } from "@tanstack/react-query"
import { expect, it } from "vitest"

import { INVENTORY } from "@/features/inventory"
import { PRODUCT_CATEGORY } from "@/features/product-category"
import { PRODUCT_TAG } from "@/features/product-tag"
import { VARIANT_ATTRIBUTE } from "@/features/variant-attribute"

import { PRODUCT } from "./product.const"
import { invalidateProductLists } from "./product.queries"

it.each([
  ["สินค้า", PRODUCT],
  ["หมวดหมู่", PRODUCT_CATEGORY],
  ["แท็ก", PRODUCT_TAG],
  ["คุณลักษณะ", VARIANT_ATTRIBUTE],
])("ล้างรายการ%sทุกหน้า แต่ไม่แตะ detail", async (_name, { queryKey }) => {
  const queryClient = new QueryClient()
  const lists = [queryKey.list({ page: 1 }), queryKey.list({ page: 2 })]
  const detail = queryKey.detail("1")
  for (const key of [...lists, detail]) queryClient.setQueryData(key, {})

  await invalidateProductLists(queryClient)

  for (const key of lists) expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
  expect(queryClient.getQueryState(detail)?.isInvalidated).toBe(false)
})

it("ล้างสต็อกทั้งรายการและรายตัว เพราะแสดงชื่อและรหัส SKU ของสินค้า", async () => {
  const queryClient = new QueryClient()
  const keys = [INVENTORY.queryKey.list({ page: 1 }), INVENTORY.queryKey.detail("1")]
  for (const key of keys) queryClient.setQueryData(key, {})

  await invalidateProductLists(queryClient)

  for (const key of keys) expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
})
