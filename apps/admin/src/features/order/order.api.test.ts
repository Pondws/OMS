import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { orderApi } from "./order.api"

const item = {
  id: "a",
  number: 1042,
  status: "PENDING",
  customerName: null,
  fulfillment: "PICKUP",
  dueAt: "2026-12-20T09:00:00.000Z",
  createdAt: "2026-12-18T09:00:00.000Z",
  total: "1430.00",
  paymentStatus: "PARTIAL",
  firstItem: { name: "เค้กวันเกิด", variantLabel: null, quantity: 1 },
  itemCount: 2,
}
const activity = {
  id: "n",
  type: "NOTE",
  fromStatus: null,
  toStatus: null,
  note: "ลูกค้าโทรมา",
  createdAt: "2026-12-18T09:00:00.000Z",
  createdBy: { id: "u", name: "สมศรี" },
}
const detail = {
  id: "a",
  number: 1042,
  status: "PENDING",
  channel: "LINE",
  fulfillment: "DELIVERY",
  dueAt: "2026-12-20T09:00:00.000Z",
  createdAt: "2026-12-18T09:00:00.000Z",
  updatedAt: "2026-12-18T09:00:00.000Z",
  customer: { id: "c", allergies: "ถั่ว", isDeleted: false },
  customerName: "สมใจ",
  customerPhone: "0812345678",
  recipientName: "สมใจ",
  recipientPhone: "0812345678",
  address: "1 ถนนสุขุมวิท",
  postalCode: null,
  allergyNote: null,
  instructions: null,
  money: {
    itemsTotal: "1470.00",
    discount: "100.00",
    discountReason: "ลูกค้าประจำ",
    deliveryFee: "60.00",
    total: "1430.00",
    paymentStatus: "PARTIAL",
    netReceived: "715.00",
    depositRequired: "715.00",
    outstanding: "715.00",
    amountToReturn: "0.00",
  },
  items: [
    {
      id: "i",
      type: "CUSTOM",
      skuId: null,
      name: "เค้กวันเกิด",
      variantLabel: null,
      skuCode: null,
      details: null,
      cakeMessage: "สุขสันต์วันเกิด",
      unitPrice: "1470.00",
      quantity: 1,
      lineTotal: "1470.00",
      images: [{ path: "references/a.webp", url: null, smallUrl: null }],
    },
  ],
  activities: [activity],
}
const counts = {
  all: 3,
  pending: 1,
  dueToday: 0,
  outstanding: 1,
  inProduction: 0,
  completed: 2,
}

const respond = (data: unknown) => vi.spyOn(apiClient, "get").mockResolvedValue({ data })

afterEach(() => vi.restoreAllMocks())

describe("orderApi", () => {
  it("รายการส่งตัวกรองไปกับคำขอ", async () => {
    const body = { data: [item], meta: { total: 1, totalPages: 1 } }
    const get = respond(body)
    const params = { page: 1, limit: 10, view: "pending" as const }

    await expect(orderApi.getAll(params)).resolves.toStrictEqual(body)
    expect(get).toHaveBeenCalledWith("/orders", { params })
  })

  it.each([
    ["ยอดรวมเป็นตัวเลข", { total: 1430 }],
    ["สถานะที่ไม่รู้จัก", { status: "DONE" }],
    ["สถานะเงินที่ไม่รู้จัก", { paymentStatus: "CONFIRMED" }],
  ])("รายการรูปแบบผิด (%s) เป็น error", async (_label, override) => {
    respond({ data: [{ ...item, ...override }], meta: { total: 1, totalPages: 1 } })
    await expect(orderApi.getAll({})).rejects.toThrow()
  })

  it("จำนวนของทุกมุมมองต้องครบ", async () => {
    const get = respond({ data: counts })
    await expect(orderApi.getCounts()).resolves.toStrictEqual(counts)
    expect(get).toHaveBeenCalledWith("/orders/counts")

    respond({ data: { ...counts, completed: undefined } })
    await expect(orderApi.getCounts()).rejects.toThrow()
  })

  it("รายละเอียดรับรูปที่ไม่มีลิงก์ และลูกค้าหน้าร้านที่ไม่มีข้อมูล", async () => {
    respond({ data: detail })
    await expect(orderApi.getById("a")).resolves.toStrictEqual(detail)

    const walkIn = { ...detail, customer: null, customerName: null, customerPhone: null }
    respond({ data: walkIn })
    await expect(orderApi.getById("a")).resolves.toStrictEqual(walkIn)
  })

  it("รายละเอียดที่ไม่มีข้อมูลการแพ้เป็น error ไม่ใช่แสดงว่าไม่แพ้", async () => {
    respond({ data: { ...detail, customer: { id: "c", isDeleted: false } } })
    await expect(orderApi.getById("a")).rejects.toThrow()

    respond({ data: { ...detail, allergyNote: undefined } })
    await expect(orderApi.getById("a")).rejects.toThrow()
  })

  it("เพิ่มบันทึกคืนรายการประวัติใหม่", async () => {
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { data: activity } })
    await expect(orderApi.addNote("a", { note: "ลูกค้าโทรมา" })).resolves.toStrictEqual(activity)
    expect(post).toHaveBeenCalledWith("/orders/a/notes", { note: "ลูกค้าโทรมา" })
  })
})
