import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { staffApi } from "./staff.api"

const item = {
  id: "a",
  name: "กนก",
  email: "kanok@example.com",
  role: "KITCHEN",
  status: "ACTIVE",
  createdAt: "2026-01-02T00:00:00.123Z",
  isLastActiveAdmin: false,
}
const permissions = {
  product: "view",
  inventory: "view",
  staff: "none",
  customer: "edit",
  order: "edit",
  payment: "edit",
  production: "view",
  report: "none",
}
const rolePermissions = {
  ADMIN: permissions,
  MANAGER: permissions,
  STAFF: permissions,
  KITCHEN: permissions,
}
const body = { data: [item], meta: { total: 1, totalPages: 1 }, rolePermissions }

const respond = (data: unknown) => vi.spyOn(apiClient, "get").mockResolvedValue({ data })

afterEach(() => vi.restoreAllMocks())

describe("staffApi.getAll", () => {
  it("ส่งตัวกรองไปกับคำขอ และคืนข้อมูลเมื่อรูปแบบถูก", async () => {
    const get = respond(body)
    const params = { page: 1, limit: 10, search: "กนก", role: "KITCHEN", status: "ACTIVE" }

    await expect(staffApi.getAll(params)).resolves.toStrictEqual(body)
    expect(get).toHaveBeenCalledWith("/staff", { params })
  })

  it.each([
    ["role ที่ไม่รู้จัก", { ...body, data: [{ ...item, role: "OWNER" }] }],
    ["ไม่บอกแอดมินคนสุดท้าย", { ...body, data: [{ ...item, isLastActiveAdmin: undefined }] }],
    ["ไม่มีตารางสิทธิ์", { ...body, rolePermissions: undefined }],
    ["ตารางสิทธิ์ขาดบาง role", { ...body, rolePermissions: { ADMIN: permissions } }],
  ])("รูปแบบผิด (%s) เป็น error", async (_label, data) => {
    respond(data)
    await expect(staffApi.getAll({})).rejects.toThrow()
  })
})
