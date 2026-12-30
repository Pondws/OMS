import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { productionApi } from "./production.api"
import { listItem, ticket } from "./production.fixtures"

const respond = (data: unknown) => vi.spyOn(apiClient, "get").mockResolvedValue({ data })

afterEach(() => vi.restoreAllMocks())

describe("productionApi", () => {
  it("รายการส่งมุมมองไปกับคำขอ และบอกจำนวนทั้งหมด", async () => {
    const body = { data: [listItem], meta: { total: 130 } }
    const get = respond(body)
    const params = { view: "week", customOnly: true } as const

    await expect(productionApi.getAll(params)).resolves.toStrictEqual(body)
    expect(get).toHaveBeenCalledWith("/production/orders", { params })
  })

  it.each([
    ["ไม่บอกว่ามีการแพ้หรือไม่", { hasAllergy: undefined }],
    ["สถานะที่ไม่ควรขึ้น", { status: "PENDING" }],
    ["เวลารับผิดรูปแบบ", { dueAt: "20/12/2026" }],
    ["ไม่มีรายการสินค้า", { items: undefined }],
  ])("รายการรูปแบบผิด (%s) เป็น error", async (_label, override) => {
    respond({ data: [{ ...listItem, ...override }], meta: { total: 1 } })
    await expect(productionApi.getAll({ view: "all", customOnly: false })).rejects.toThrow()
  })

  it("ไม่มีจำนวนทั้งหมดเป็น error ไม่ใช่แสดงว่าครบแล้ว", async () => {
    respond({ data: [listItem] })
    await expect(productionApi.getAll({ view: "all", customOnly: false })).rejects.toThrow()
  })

  it("ใบงานรับรูปที่ไม่มีลิงก์", async () => {
    const image = { path: "references/a.webp", url: null, smallUrl: null }
    const body = { ...ticket, items: [{ ...ticket.items[0], images: [image] }] }
    const get = respond({ data: body })

    await expect(productionApi.getById("a")).resolves.toStrictEqual(body)
    expect(get).toHaveBeenCalledWith("/production/orders/a")
  })

  it.each([
    ["ไม่มีการแพ้ของลูกค้า", { customerAllergies: undefined }],
    ["ไม่มีการแพ้ของออเดอร์", { allergyNote: undefined }],
    ["ไม่มีขั้นถัดไป", { steps: undefined }],
    ["ไม่บอกเหตุผลที่กดไม่ได้", { steps: [{ ...ticket.steps[0], blockers: undefined }] }],
    ["ไม่บอกสต็อกที่จะตัด", { steps: [{ ...ticket.steps[0], notices: undefined }] }],
  ])("ใบงานรูปแบบผิด (%s) เป็น error", async (_label, override) => {
    respond({ data: { ...ticket, ...override } })
    await expect(productionApi.getById("a")).rejects.toThrow()
  })

  it("เปลี่ยนสถานะส่งเวอร์ชันที่เห็น และรับสถานะที่คนอื่นเปลี่ยนต่อไปแล้วได้", async () => {
    const saved = { id: "a", status: "COMPLETED", updatedAt: ticket.updatedAt }
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { data: saved } })
    const body = { from: "IN_PRODUCTION", to: "READY", updatedAt: ticket.updatedAt } as const

    await expect(productionApi.changeStatus("a", body)).resolves.toStrictEqual(saved)
    expect(post).toHaveBeenCalledWith("/production/orders/a/status", body)
  })
})
