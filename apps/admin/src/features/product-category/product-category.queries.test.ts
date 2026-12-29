import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { afterEach, expect, it, vi } from "vitest"

import { PRODUCT } from "@/features/product/product.const"
import { apiClient } from "@/lib/api-client"

import { PRODUCT_CATEGORY } from "./product-category.const"
import { deleteProductCategoryMutation } from "./product-category.queries"

const { queryKey } = PRODUCT_CATEGORY
const lists = [queryKey.list({ page: 1 }), queryKey.list({ page: 2 })]
const detail = queryKey.detail("a")
const product = PRODUCT.queryKey.detail("p")

const run = (moveTo?: string) => {
  const queryClient = new QueryClient()
  for (const key of [...lists, detail, product]) queryClient.setQueryData(key, {})
  const observer = new MutationObserver(queryClient, deleteProductCategoryMutation(queryClient))
  return {
    result: observer.mutate({ id: "a", detach: false, moveTo }),
    stateOf: (key: readonly unknown[]) => queryClient.getQueryState(key),
  }
}

afterEach(() => vi.restoreAllMocks())

it("ย้ายแล้วลบ ส่งปลายทาง ล้างรายการหมวดและสินค้า และลบ detail ออกจาก cache", async () => {
  const remove = vi.spyOn(apiClient, "delete").mockResolvedValue({ data: "" })
  const { result, stateOf } = run("b")
  await result

  expect(remove).toHaveBeenCalledExactlyOnceWith("/product-categories/a", {
    params: { moveTo: "b" },
  })
  for (const key of [...lists, product]) expect(stateOf(key)?.isInvalidated).toBe(true)
  expect(stateOf(detail)).toBeUndefined()
})

it("ลบโดยไม่ย้าย ไม่แตะข้อมูลสินค้า", async () => {
  vi.spyOn(apiClient, "delete").mockResolvedValue({ data: "" })
  const { result, stateOf } = run()
  await result

  for (const key of lists) expect(stateOf(key)?.isInvalidated).toBe(true)
  expect(stateOf(product)?.isInvalidated).toBe(false)
})

it("ไม่สำเร็จก็ล้างรายการหมวดและสินค้า เพราะ API อาจย้ายไปแล้ว", async () => {
  vi.spyOn(apiClient, "delete").mockRejectedValue(new Error("fail"))
  const { result, stateOf } = run("b")
  await expect(result).rejects.toThrow("fail")

  for (const key of [...lists, product]) expect(stateOf(key)?.isInvalidated).toBe(true)
  expect(stateOf(detail)?.isInvalidated).toBe(false)
})
