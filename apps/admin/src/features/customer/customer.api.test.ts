import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { customerApi } from "./customer.api"

const item = {
  id: "a",
  name: "สมใจ",
  phone: "0812345678",
  email: null,
  orderCount: 2,
  totalSpent: "100.10",
  lastOrderedAt: null,
}
const address = {
  id: "b",
  label: null,
  recipientName: "สมใจ",
  recipientPhone: "0812345678",
  address: "1 ถนนสุขุมวิท",
  postalCode: null,
  isDefault: true,
}
const detail = {
  id: "a",
  name: "สมใจ",
  phone: "0812345678",
  email: null,
  allergies: "ถั่ว",
  note: null,
  createdAt: "2026-01-02T00:00:00.123Z",
  updatedAt: "2026-01-02T00:00:00.123Z",
  addresses: [address],
}
const form = { name: "สมใจ", phone: "0812345678", email: "", allergies: "", note: "" }

afterEach(() => vi.restoreAllMocks())

describe("customerApi", () => {
  it("รายการส่งคำค้นไปกับคำขอ", async () => {
    const body = { data: [item], meta: { total: 1, totalPages: 1 } }
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: body })
    const params = { page: 1, limit: 10, search: "081" }

    await expect(customerApi.getAll(params)).resolves.toStrictEqual(body)
    expect(get).toHaveBeenCalledWith("/customers", { params })
  })

  it.each([
    ["ยอดซื้อเป็นตัวเลข", { ...item, totalSpent: 100.1 }],
    ["ไม่มีเบอร์", { ...item, phone: null }],
  ])("รายการรูปแบบผิด (%s) เป็น error", async (_label, row) => {
    const body = { data: [row], meta: { total: 1, totalPages: 1 } }
    vi.spyOn(apiClient, "get").mockResolvedValue({ data: body })
    await expect(customerApi.getAll({})).rejects.toThrow()
  })

  it("แก้ไขส่ง updatedAt ที่โหลดไว้ไปด้วย", async () => {
    const put = vi.spyOn(apiClient, "put").mockResolvedValue({ data: { data: detail } })
    const body = { ...form, updatedAt: detail.updatedAt }

    await expect(customerApi.update("a", body)).resolves.toStrictEqual(detail)
    expect(put).toHaveBeenCalledWith("/customers/a", body)
  })

  it("ลบส่งออเดอร์ที่มีเงินค้างซึ่งแสดงไปแล้ว", async () => {
    const del = vi.spyOn(apiClient, "delete").mockResolvedValue({ data: "" })
    await customerApi.deleteById({ id: "a", shownOrderIds: ["o"] })
    expect(del).toHaveBeenCalledWith("/customers/a", { data: { shownOrderIds: ["o"] } })
  })

  it("รายการเงินค้างที่รูปแบบผิดเป็น error", async () => {
    const order = {
      id: "o",
      number: 1001,
      outstanding: "100.00",
      amountToReturn: "0.00",
      pendingAmount: "0.00",
    }
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: { data: [order] } })
    await expect(customerApi.getOpenMoney("a")).resolves.toStrictEqual([order])
    expect(get).toHaveBeenCalledWith("/customers/a/open-money")

    get.mockResolvedValue({ data: { data: [{ ...order, outstanding: 100 }] } })
    await expect(customerApi.getOpenMoney("a")).rejects.toThrow()
  })

  it("ที่อยู่ใช้ path ใต้ลูกค้า", async () => {
    const patch = vi.spyOn(apiClient, "patch").mockResolvedValue({ data: { data: address } })
    const del = vi.spyOn(apiClient, "delete").mockResolvedValue({ data: "" })

    await customerApi.setDefaultAddress("a", "b")
    await customerApi.deleteAddress("a", "b")

    expect(patch).toHaveBeenCalledWith("/customers/a/addresses/b/default")
    expect(del).toHaveBeenCalledWith("/customers/a/addresses/b")
  })
})
