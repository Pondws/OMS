import { afterEach, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { customerApi } from "./customer/customer.api"
import { inventoryApi } from "./inventory/inventory.api"
import { orderApi } from "./order/order.api"
import { paymentApi } from "./payment/payment.api"
import { productCategoryApi } from "./product-category/product-category.api"
import { productTagApi } from "./product-tag/product-tag.api"
import { productApi } from "./product/product.api"
import { staffApi } from "./staff/staff.api"
import { variantAttributeApi } from "./variant-attribute/variant-attribute.api"

afterEach(() => vi.restoreAllMocks())

type GetList = (params: never) => Promise<unknown>

// API ไม่สนใจพารามิเตอร์ที่ไม่รู้จัก ถ้าลืมแปลง ตารางจะไม่เรียงโดยไม่มี error
it.each<[string, GetList]>([
  ["ลูกค้า", customerApi.getAll],
  ["สินค้า", productApi.getAll],
  ["หมวดหมู่", productCategoryApi.getAll],
  ["แท็ก", productTagApi.getAll],
  ["คุณลักษณะ", variantAttributeApi.getAll],
  ["สต็อก", inventoryApi.getAll],
  ["ประวัติสต็อก", inventoryApi.getMovements],
  ["ออเดอร์", orderApi.getAll],
  ["รายการเงิน", paymentApi.getAll],
  ["พนักงาน", staffApi.getAll],
])("%s ส่งการเรียงเป็น sortBy และ sortDir", async (_name, getAll) => {
  const stop = new Error("ไม่ต้องอ่านคำตอบ")
  const get = vi.spyOn(apiClient, "get").mockRejectedValue(stop)
  const sort = [
    { sortBy: "status", sortDir: "desc" },
    { sortBy: "name", sortDir: "asc" },
  ]

  await expect(getAll({ page: 2, limit: 10, sort } as never)).rejects.toBe(stop)

  expect(get.mock.calls[0][1]?.params).toEqual({
    page: 2,
    limit: 10,
    sortBy: "status,name",
    sortDir: "desc,asc",
  })
})
