import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { PRODUCT_SET as MODULE } from "./product-set.const"
import { fixedItem, PRODUCT_SET, setValues } from "./product-set.fixtures"
import { toPayload } from "./product-set.mapper"
import {
  deleteProductSetMutation,
  saveProductSetMutation,
  setProductSetStatusMutation,
} from "./product-set.queries"

const { queryKey } = MODULE
const lists = [queryKey.list({ page: 1 }), queryKey.list({ page: 2 })]
const detail = queryKey.detail("a")
const otherDetail = queryKey.detail("b")

const seed = () => {
  const queryClient = new QueryClient()
  for (const key of [...lists, detail, otherDetail]) queryClient.setQueryData(key, {})
  const stateOf = (key: readonly unknown[]) => queryClient.getQueryState(key)
  return { queryClient, stateOf }
}

afterEach(() => vi.restoreAllMocks())

describe("บันทึก", () => {
  const save = (queryClient: QueryClient) =>
    new MutationObserver(queryClient, saveProductSetMutation(queryClient, "a")).mutate(
      toPayload(setValues([fixedItem()])),
    )

  it("สำเร็จแล้วล้างทั้งรายการและ detail", async () => {
    vi.spyOn(apiClient, "put").mockResolvedValue({ data: { data: PRODUCT_SET } })
    const { queryClient, stateOf } = seed()
    await save(queryClient)
    for (const key of [...lists, detail]) expect(stateOf(key)?.isInvalidated).toBe(true)
  })

  it("ไม่สำเร็จ เช่น 409 ไม่แตะ detail เพราะจะไปทับฟอร์มที่กำลังกรอก", async () => {
    vi.spyOn(apiClient, "put").mockRejectedValue(new Error("fail"))
    const { queryClient, stateOf } = seed()
    await expect(save(queryClient)).rejects.toThrow("fail")
    for (const key of lists) expect(stateOf(key)?.isInvalidated).toBe(true)
    expect(stateOf(detail)?.isInvalidated).toBe(false)
  })
})

describe("เมนูของการ์ด", () => {
  const changeStatus = (queryClient: QueryClient) =>
    new MutationObserver(queryClient, setProductSetStatusMutation(queryClient)).mutate({
      id: "a",
      status: "INACTIVE",
    })
  const remove = (queryClient: QueryClient) =>
    new MutationObserver(queryClient, deleteProductSetMutation(queryClient)).mutate({
      id: "a",
      detach: false,
    })

  // ฟอร์มที่เปิดจาก cache เก่าจะมี updatedAt เก่า บันทึกแล้วได้ 409
  const expectRefreshed = (stateOf: ReturnType<typeof seed>["stateOf"]) => {
    for (const key of lists) expect(stateOf(key)?.isInvalidated).toBe(true)
    expect(stateOf(detail)).toBeUndefined()
    expect(stateOf(otherDetail)?.isInvalidated).toBe(false)
  }

  it("เปลี่ยนสถานะแล้วล้างรายการ และลบ detail ออกจาก cache", async () => {
    const patch = vi.spyOn(apiClient, "patch").mockResolvedValue({ data: { data: PRODUCT_SET } })
    const { queryClient, stateOf } = seed()
    await changeStatus(queryClient)
    expect(patch).toHaveBeenCalledExactlyOnceWith("/product-sets/a/status", { status: "INACTIVE" })
    expectRefreshed(stateOf)
  })

  it("ลบแล้วล้างรายการ และลบ detail ออกจาก cache", async () => {
    const del = vi.spyOn(apiClient, "delete").mockResolvedValue({ data: "" })
    const { queryClient, stateOf } = seed()
    await remove(queryClient)
    expect(del).toHaveBeenCalledExactlyOnceWith("/product-sets/a")
    expectRefreshed(stateOf)
  })

  it.each([
    ["เปลี่ยนสถานะ", changeStatus],
    ["ลบ", remove],
  ])("%sไม่สำเร็จก็ล้างเหมือนกัน เพราะ API อาจทำไปแล้ว", async (_name, run) => {
    vi.spyOn(apiClient, "patch").mockRejectedValue(new Error("fail"))
    vi.spyOn(apiClient, "delete").mockRejectedValue(new Error("fail"))
    const { queryClient, stateOf } = seed()
    await expect(run(queryClient)).rejects.toThrow("fail")
    expectRefreshed(stateOf)
  })
})
