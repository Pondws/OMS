import { NextRequest } from "next/server"
import axios from "axios"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { proxy } from "./proxy"

const ORIGIN = "http://localhost:3000"

const open = async (path: string, { hasCookie }: { hasCookie: boolean }) => {
  const headers = hasCookie ? { cookie: "better-auth.session_token=token" } : undefined
  const res = await proxy(new NextRequest(`${ORIGIN}${path}`, { headers }))
  return res.headers.get("location")?.replace(ORIGIN, "") ?? null
}

const mockSession = (data: unknown) => vi.spyOn(axios, "get").mockResolvedValue({ data })

beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}))
afterEach(() => void vi.restoreAllMocks())

describe("proxy", () => {
  it("ล็อกอินอยู่แล้วเปิดหน้าเข้าสู่ระบบ ให้ / เลือกหน้าแรกตามสิทธิ์", async () => {
    mockSession({ user: { id: "u1" } })
    expect(await open("/login", { hasCookie: true })).toBe("/")
  })

  it.each(["/", "/orders/abc", "/orders?status=READY", "/inventory", "/staff"])(
    "ล็อกอินอยู่แล้วเปิด %s ได้เลย",
    async (path) => {
      mockSession({ user: { id: "u1" } })
      expect(await open(path, { hasCookie: true })).toBeNull()
    },
  )

  it("cookie ค้างแต่ session หมดอายุ อยู่หน้าเข้าสู่ระบบได้ ไม่วนกลับไป /", async () => {
    mockSession(null)
    expect(await open("/login", { hasCookie: true })).toBeNull()
  })

  it("ตรวจ session ไม่ได้ อยู่หน้าเข้าสู่ระบบได้", async () => {
    vi.spyOn(axios, "get").mockRejectedValue(new Error("Network Error"))
    expect(await open("/login", { hasCookie: true })).toBeNull()
  })

  it.each(["/", "/orders/abc"])("ยังไม่ล็อกอินเปิด %s ไปหน้าเข้าสู่ระบบ", async (path) => {
    expect(await open(path, { hasCookie: false })).toBe("/login")
  })
})
