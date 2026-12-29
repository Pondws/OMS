import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { VARIANT_ATTRIBUTE } from "./variant-attribute.const"
import {
  deleteVariantAttributeMutation,
  setVariantAttributeStatusMutation,
} from "./variant-attribute.queries"

const { queryKey } = VARIANT_ATTRIBUTE
const lists = [queryKey.list({ page: 1 }), queryKey.list({ page: 2 })]
const detail = queryKey.detail("a")
const otherDetail = queryKey.detail("b")

const seed = () => {
  const queryClient = new QueryClient()
  for (const key of [...lists, detail, otherDetail]) queryClient.setQueryData(key, {})
  const isInvalidated = (key: readonly unknown[]) => queryClient.getQueryState(key)?.isInvalidated
  return { queryClient, isInvalidated }
}

const summary = {
  id: "a",
  name: "สี",
  code: "COLOR",
  type: "TEXT",
  status: "INACTIVE",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
}

afterEach(() => vi.restoreAllMocks())

describe("เปลี่ยนสถานะคุณลักษณะ", () => {
  const run = (queryClient: QueryClient) =>
    new MutationObserver(queryClient, setVariantAttributeStatusMutation(queryClient)).mutate({
      id: "a",
      status: "INACTIVE",
    })

  it("สำเร็จแล้วล้างทั้งรายการและ detail", async () => {
    vi.spyOn(apiClient, "patch").mockResolvedValue({ data: { data: summary } })
    const { queryClient, isInvalidated } = seed()

    await run(queryClient)

    for (const key of [...lists, detail]) expect(isInvalidated(key)).toBe(true)
  })

  it("ไม่สำเร็จล้างเฉพาะรายการ", async () => {
    vi.spyOn(apiClient, "patch").mockRejectedValue(new Error("fail"))
    const { queryClient, isInvalidated } = seed()

    await expect(run(queryClient)).rejects.toThrow("fail")

    for (const key of lists) expect(isInvalidated(key)).toBe(true)
    expect(isInvalidated(detail)).toBe(false)
  })
})

describe("ลบคุณลักษณะ", () => {
  const run = (queryClient: QueryClient) =>
    new MutationObserver(queryClient, deleteVariantAttributeMutation(queryClient)).mutate({
      id: "a",
      detach: false,
    })

  it("เรียก path ของรายการนั้น ลบ detail ออกจาก cache และล้างรายการ", async () => {
    const remove = vi.spyOn(apiClient, "delete").mockResolvedValue({ data: "" })
    const { queryClient, isInvalidated } = seed()

    await run(queryClient)

    expect(remove).toHaveBeenCalledExactlyOnceWith("/variant-attributes/a")
    expect(queryClient.getQueryState(detail)).toBeUndefined()
    expect(isInvalidated(otherDetail)).toBe(false)
    for (const key of lists) expect(isInvalidated(key)).toBe(true)
  })

  it("ไม่สำเร็จเก็บ detail ไว้ และล้างรายการ", async () => {
    vi.spyOn(apiClient, "delete").mockRejectedValue(new Error("fail"))
    const { queryClient, isInvalidated } = seed()

    await expect(run(queryClient)).rejects.toThrow("fail")

    expect(isInvalidated(detail)).toBe(false)
    for (const key of lists) expect(isInvalidated(key)).toBe(true)
  })
})
