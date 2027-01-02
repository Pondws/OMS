import { QueryClient } from "@tanstack/react-query"
import { AxiosError, type AxiosAdapter } from "axios"
import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "./api-client"
import { clearSession, meQuery, reloadPermissionsOnForbidden } from "./me-query"

const ME = {
  id: "u1",
  name: "สมชาย",
  email: "a@example.com",
  role: "STAFF",
  permissions: {
    product: "view",
    inventory: "view",
    staff: "none",
    customer: "edit",
    order: "edit",
    payment: "edit",
    production: "view",
    report: "none",
  },
}

const respond = (status: number, data: unknown) => {
  const adapter: AxiosAdapter = async (config) => {
    const response = { status, data, statusText: "", headers: {}, config }
    if (!config.validateStatus || config.validateStatus(status)) return response
    throw new AxiosError("failed", undefined, config, null, response)
  }
  apiClient.defaults.adapter = vi.fn(adapter)
}

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })
const originalAdapter = apiClient.defaults.adapter

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  vi.unstubAllGlobals()
})

describe("meQuery", () => {
  it("อ่านสิทธิ์จาก GET /me", async () => {
    respond(200, { data: ME })
    const me = await newClient().fetchQuery(meQuery)

    expect(me?.permissions).toEqual(ME.permissions)
    expect(vi.mocked(apiClient.defaults.adapter as AxiosAdapter).mock.calls[0][0].url).toBe("/me")
  })

  it("401 คือยังไม่ล็อกอิน ไม่โหลดหน้าใหม่ เพราะหน้า /login เรียกด้วย จะวนไม่จบ", async () => {
    const replace = vi.fn()
    vi.stubGlobal("window", { location: { replace } })
    respond(401, { message: "Unauthorized" })

    expect(await newClient().fetchQuery(meQuery)).toBeNull()
    expect(replace).not.toHaveBeenCalled()
  })

  it.each([
    ["ไม่มี permissions", { ...ME, permissions: undefined }],
    ["ขาดบาง feature", { ...ME, permissions: { ...ME.permissions, payment: undefined } }],
    ["ระดับที่ไม่รู้จัก", { ...ME, permissions: { ...ME.permissions, product: "owner" } }],
  ])("คำตอบผิดรูปแบบ (%s) เป็น error ไม่ถือว่ามีสิทธิ์", async (_name, data) => {
    respond(200, { data })
    await expect(newClient().fetchQuery(meQuery)).rejects.toThrow()
  })

  it("เซิร์ฟเวอร์ล่มเป็น error ไม่ใช่ยังไม่ล็อกอิน", async () => {
    respond(500, {})
    await expect(newClient().fetchQuery(meQuery)).rejects.toThrow()
  })
})

describe("clearSession", () => {
  it("ล้างผู้ใช้และข้อมูลที่ cache ไว้ของบัญชีเดิม", async () => {
    const client = newClient()
    client.setQueryData(meQuery.queryKey, ME as never)
    client.setQueryData(["product", "list"], [1])

    await clearSession(client)

    expect(client.getQueryData(meQuery.queryKey)).toBeNull()
    expect(client.getQueryData(["product", "list"])).toBeUndefined()
  })

  it("ล้างตัวกรองที่จำไว้ เพราะคำค้นอาจเป็นชื่อหรือเบอร์ลูกค้า", async () => {
    const items = new Map([["list-query:u1:/customers", "search=0812345678"]])
    vi.stubGlobal("sessionStorage", {
      length: items.size,
      key: (index: number) => [...items.keys()][index] ?? null,
      removeItem: (key: string) => items.delete(key),
    })

    await clearSession(newClient())

    expect(items.size).toBe(0)
  })

  it("คำตอบ /me ที่ค้างอยู่ไม่เขียนบัญชีเดิมกลับมา", async () => {
    let finish = () => {}
    apiClient.defaults.adapter = (config) =>
      new Promise((resolve) => {
        finish = () =>
          resolve({ status: 200, data: { data: ME }, statusText: "", headers: {}, config })
      })
    const client = newClient()
    const pending = client.fetchQuery(meQuery).catch(() => null)
    await vi.waitFor(() => expect(client.isFetching()).toBe(1))

    await clearSession(client)
    finish()
    await pending

    expect(client.getQueryData(meQuery.queryKey)).toBeNull()
  })
})

describe("reloadPermissionsOnForbidden", () => {
  it.each([
    [403, true],
    [409, false],
    [500, false],
  ])("ได้ %s: โหลดสิทธิ์ใหม่ = %s และยังส่ง error ต่อ", async (status, isReloaded) => {
    const client = newClient()
    client.setQueryData(meQuery.queryKey, ME as never)
    const stop = reloadPermissionsOnForbidden(client)
    respond(status, { message: "คุณไม่มีสิทธิ์ทำรายการนี้" })

    await expect(apiClient.post("/products", {})).rejects.toMatchObject({ response: { status } })
    expect(client.getQueryState(meQuery.queryKey)?.isInvalidated).toBe(isReloaded)
    stop()
  })
})
