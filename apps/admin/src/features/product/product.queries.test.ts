import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

import { INVENTORY } from "@/features/inventory"
import { PRODUCT_CATEGORY } from "@/features/product-category"
import { PRODUCT_TAG } from "@/features/product-tag"
import { VARIANT_ATTRIBUTE } from "@/features/variant-attribute"
import { apiClient } from "@/lib/api-client"

import { PRODUCT } from "./product.const"
import {
  deleteProductMutation,
  invalidateProductLists,
  setProductStatusMutation,
} from "./product.queries"

afterEach(() => vi.restoreAllMocks())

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
  const keys = [
    INVENTORY.queryKey.list({ page: 1 }),
    INVENTORY.queryKey.detail("1"),
    // สร้าง SKU พร้อมสต็อกเริ่มต้นทำให้มีประวัติใหม่
    INVENTORY.queryKey.movements({ page: 1 }),
  ]
  for (const key of keys) queryClient.setQueryData(key, {})

  await invalidateProductLists(queryClient)

  for (const key of keys) expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
})

describe("เมนูแถว", () => {
  const { queryKey } = PRODUCT
  const lists = [
    queryKey.list({ page: 1 }),
    PRODUCT_CATEGORY.queryKey.list({ page: 1 }),
    INVENTORY.queryKey.list({ page: 1 }),
  ]
  const [detail, otherDetail] = [queryKey.detail("a"), queryKey.detail("b")]

  const createClient = () => {
    const queryClient = new QueryClient()
    for (const key of [...lists, detail, otherDetail]) queryClient.setQueryData(key, {})
    return queryClient
  }
  const changeStatus = (queryClient: QueryClient) =>
    new MutationObserver(queryClient, setProductStatusMutation(queryClient)).mutate({
      id: "a",
      status: "INACTIVE",
    })
  const remove = (queryClient: QueryClient) =>
    new MutationObserver(queryClient, deleteProductMutation(queryClient)).mutate({
      id: "a",
      detach: false,
    })

  // ฟอร์มที่เปิดจาก cache เก่าจะมี updatedAt เก่า บันทึกแล้วได้ 409
  const expectRefreshed = (queryClient: QueryClient) => {
    for (const key of lists) expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryState(detail)).toBeUndefined()
    expect(queryClient.getQueryState(otherDetail)?.isInvalidated).toBe(false)
  }

  it("เปลี่ยนสถานะแล้วล้างรายการ และลบ detail ออกจาก cache", async () => {
    const patch = vi.spyOn(apiClient, "patch").mockResolvedValue({ data: { data: {} } })
    const queryClient = createClient()
    await changeStatus(queryClient)

    expect(patch).toHaveBeenCalledExactlyOnceWith("/products/a/status", { status: "INACTIVE" })
    expectRefreshed(queryClient)
  })

  it("ลบแล้วล้างรายการ และลบ detail ออกจาก cache", async () => {
    const del = vi.spyOn(apiClient, "delete").mockResolvedValue({ data: "" })
    const queryClient = createClient()
    await remove(queryClient)

    expect(del).toHaveBeenCalledExactlyOnceWith("/products/a")
    expectRefreshed(queryClient)
  })

  it.each([
    ["เปลี่ยนสถานะ", changeStatus],
    ["ลบ", remove],
  ])("%sไม่สำเร็จก็ล้างเหมือนกัน เพราะ API อาจทำไปแล้ว", async (_name, run) => {
    vi.spyOn(apiClient, "patch").mockRejectedValue(new Error("fail"))
    vi.spyOn(apiClient, "delete").mockRejectedValue(new Error("fail"))
    const queryClient = createClient()
    await expect(run(queryClient)).rejects.toThrow("fail")

    expectRefreshed(queryClient)
  })
})
