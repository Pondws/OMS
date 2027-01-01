import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { inventoryApi } from "./inventory.api"

const item = {
  id: "k",
  sku: "CHOC-1",
  stock: 3,
  reserved: 5,
  stockStatus: "LOW_STOCK",
  status: "ACTIVE",
  product: { id: "p", name: "เค้ก", coverUrl: null },
  variantLabel: "",
}
const movement = {
  id: "m",
  delta: -2,
  stockAfter: 3,
  reason: "DAMAGED",
  note: null,
  createdById: null,
  createdAt: "2026-01-02T00:00:00.123Z",
}
const meta = { total: 1, totalPages: 1 }

const respond = (method: "get" | "post", body: unknown) =>
  vi.spyOn(apiClient, method).mockResolvedValue({ data: body })

afterEach(() => vi.restoreAllMocks())

describe("getAll", () => {
  it("คืนข้อมูลเมื่อรูปแบบถูก", async () => {
    respond("get", { data: [item], meta })
    await expect(inventoryApi.getAll({})).resolves.toStrictEqual({ data: [item], meta })
  })

  it.each([
    ["ไม่มีสต็อก", { data: [{ ...item, stock: undefined }], meta }],
    ["ไม่มียอดจอง", { data: [{ ...item, reserved: undefined }], meta }],
    ["ไม่มี meta", { data: [item] }],
    ["ไม่ใช่ JSON ของ API", "<html></html>"],
  ])("รูปแบบผิด (%s) เป็น error", async (_label, body) => {
    respond("get", body)
    await expect(inventoryApi.getAll({})).rejects.toThrow()
  })
})

describe("getCounts", () => {
  it("คืนจำนวนที่ใกล้หมดและหมด ขาดไปเป็น error ไม่ใช่แสดงว่าไม่มี", async () => {
    respond("get", { data: { low: 2, out: 1 } })
    await expect(inventoryApi.getCounts()).resolves.toStrictEqual({ low: 2, out: 1 })

    respond("get", { data: { low: 2 } })
    await expect(inventoryApi.getCounts()).rejects.toThrow()
  })
})

describe("getById", () => {
  const detail = { ...item, recentMovement: [movement], movementCount: 4 }

  it("คืนข้อมูลเมื่อรูปแบบถูก", async () => {
    respond("get", { data: detail })
    await expect(inventoryApi.getById("k")).resolves.toStrictEqual(detail)
  })

  it.each([
    ["ไม่มีรายการล่าสุด", { ...detail, recentMovement: undefined }],
    ["เหตุผลที่ไม่รู้จัก", { ...detail, recentMovement: [{ ...movement, reason: "LOST" }] }],
  ])("รูปแบบผิด (%s) เป็น error", async (_label, data) => {
    respond("get", { data })
    await expect(inventoryApi.getById("k")).rejects.toThrow()
  })
})

describe("adjust", () => {
  const body = { skuId: "k", type: "DAMAGED", quantity: 2 } as const
  const result = { skuId: "k", stock: 3, stockStatus: "LOW_STOCK", movement }

  it("คืนข้อมูลเมื่อรูปแบบถูก", async () => {
    respond("post", { data: result })
    await expect(inventoryApi.adjust(body)).resolves.toStrictEqual(result)
  })

  it("ไม่มียอดหลังปรับเป็น error", async () => {
    respond("post", { data: { ...result, stock: undefined } })
    await expect(inventoryApi.adjust(body)).rejects.toThrow()
  })
})

describe("getMovements", () => {
  const row = {
    id: "m",
    createdAt: "2026-01-02T00:00:00.123Z",
    delta: 5,
    stockAfter: 5,
    reason: "INITIAL",
    note: "ล็อตแรก",
    sku: { id: "k", code: "CHOC-1", isDeleted: true },
    product: { id: "p", name: "เค้ก" },
    variantLabel: "1 ปอนด์",
    createdBy: { id: "u", name: "สมชาย" },
    order: { id: "o", number: 1042 },
  }
  const filteredSku = {
    id: "k",
    code: "CHOC-1",
    isDeleted: true,
    productName: "เค้ก",
    variantLabel: "1 ปอนด์",
  }

  it("ส่งตัวกรองไปกับคำขอ และคืนข้อมูลเมื่อรูปแบบถูก", async () => {
    const body = {
      data: [row, { ...row, note: null, createdBy: null, order: null }],
      meta,
      filteredSku,
    }
    const get = respond("get", body)
    const params = { page: 1, skuId: "k", startDate: "2026-01-01", endDate: "2026-01-02" }

    await expect(inventoryApi.getMovements(params)).resolves.toStrictEqual(body)
    expect(get).toHaveBeenCalledWith("/inventory/movements", { params })
  })

  it("ไม่ได้กรอง SKU ได้ filteredSku เป็น null", async () => {
    respond("get", { data: [], meta, filteredSku: null })
    await expect(inventoryApi.getMovements({})).resolves.toMatchObject({ filteredSku: null })
  })

  it.each([
    ["ไม่บอกว่าลบแล้ว", { data: [{ ...row, sku: { id: "k", code: "A" } }], meta, filteredSku }],
    ["เหตุผลที่ไม่รู้จัก", { data: [{ ...row, reason: "LOST" }], meta, filteredSku }],
    ["ไม่มีช่องออเดอร์", { data: [{ ...row, order: undefined }], meta, filteredSku }],
    ["ไม่มี filteredSku", { data: [row], meta }],
  ])("รูปแบบผิด (%s) เป็น error", async (_label, body) => {
    respond("get", body)
    await expect(inventoryApi.getMovements({})).rejects.toThrow()
  })
})
