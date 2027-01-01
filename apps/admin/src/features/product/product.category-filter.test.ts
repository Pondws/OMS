import { afterEach, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { loadCategoryFilterOptions } from "./product.category-filter"

afterEach(() => vi.restoreAllMocks())

it("ขอหมวดที่ปิดด้วย และบอกว่าปิดใช้งาน", async () => {
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({
    data: {
      data: [
        { value: "a", label: "เค้ก", status: "ACTIVE" },
        { value: "b", label: "เค้ก › ผลไม้", status: "INACTIVE" },
      ],
    },
  })

  expect(await loadCategoryFilterOptions("เค้ก")).toEqual([
    { value: "a", label: "เค้ก", description: undefined },
    { value: "b", label: "เค้ก › ผลไม้", description: "ปิดใช้งาน" },
  ])
  expect(get).toHaveBeenCalledExactlyOnceWith("/product-categories/options", {
    params: { search: "เค้ก", includeInactive: true },
  })
})
