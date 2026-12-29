import { QueryClient } from "@tanstack/react-query"
import { expect, it } from "vitest"

import { PRODUCT } from "@/features/product/product.const"

import { INVENTORY } from "./inventory.const"
import { invalidateStock } from "./inventory.queries"

it("ปรับสต็อกแล้วล้างสต็อกและรายการสินค้า แต่ไม่แตะ detail ของสินค้า", async () => {
  const queryClient = new QueryClient()
  const stale = [
    INVENTORY.queryKey.list({ page: 1 }),
    INVENTORY.queryKey.detail("1"),
    INVENTORY.queryKey.movements({ skuId: "1" }),
    PRODUCT.queryKey.list({ page: 1 }),
  ]
  const detail = PRODUCT.queryKey.detail("1")
  for (const key of [...stale, detail]) queryClient.setQueryData(key, {})

  await invalidateStock(queryClient)

  for (const key of stale) expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
  expect(queryClient.getQueryState(detail)?.isInvalidated).toBe(false)
})
