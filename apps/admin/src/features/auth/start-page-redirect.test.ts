import { createElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

import Home from "@/app/page"
import { meQuery } from "@/lib/me-query"
import type { Permissions } from "@/lib/permissions"

const redirect = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({ redirect, useRouter: () => ({ replace: vi.fn() }) }))

const KITCHEN: Permissions = {
  product: "view",
  inventory: "edit",
  staff: "none",
  customer: "none",
  order: "none",
  payment: "none",
  production: "edit",
  report: "none",
}
const ME = { id: "u1", name: "สมชาย", email: "a@example.com", permissions: KITCHEN }

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })
const open = (client: QueryClient) =>
  renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(Home)))

beforeEach(() => redirect.mockReset())

describe("หน้า /", () => {
  it("รู้สิทธิ์แล้วไปหน้าแรกของบัญชีนั้น", () => {
    const client = newClient()
    client.setQueryData(meQuery.queryKey, ME)
    open(client)

    expect(redirect).toHaveBeenCalledExactlyOnceWith("/production")
  })

  it("ยังโหลดสิทธิ์ไม่เสร็จให้รอ ไม่พาไปหน้าไหน", () => {
    expect(open(newClient())).toContain("animate-spin")
    expect(redirect).not.toHaveBeenCalled()
  })

  it.each([
    [
      "เก่าเกินกำหนด",
      (client: QueryClient) => client.setQueryData(meQuery.queryKey, ME, { updatedAt: 1 }),
    ],
    [
      "ถูกสั่งให้โหลดใหม่",
      (client: QueryClient) => {
        client.setQueryData(meQuery.queryKey, ME)
        void client.invalidateQueries({ queryKey: meQuery.queryKey })
      },
    ],
  ])("สิทธิ์ที่จำไว้%s ให้รอของใหม่ เพราะอาจเป็นของบัญชีก่อน", (_name, remember) => {
    const client = newClient()
    remember(client)

    expect(open(client)).toContain("animate-spin")
    expect(redirect).not.toHaveBeenCalled()
  })

  it("session หมดอายุไม่พาไปหน้าไหนเอง ให้ AuthGuard พาไปหน้าเข้าสู่ระบบ", () => {
    const client = newClient()
    client.setQueryData(meQuery.queryKey, null)

    expect(open(client)).toBe("")
    expect(redirect).not.toHaveBeenCalled()
  })

  it("โหลดสิทธิ์ไม่สำเร็จแสดงปุ่มลองอีกครั้ง", async () => {
    const client = newClient()
    await client.prefetchQuery({
      ...meQuery,
      queryFn: () => Promise.reject(new Error("Network Error")),
    })
    // ปิดการโหลดซ้ำตอนเปิดหน้า เพื่อดูสถานะหลังโหลดพลาด
    client.setDefaultOptions({ queries: { retryOnMount: false } })

    expect(open(client)).toContain("ลองอีกครั้ง")
    expect(redirect).not.toHaveBeenCalled()
  })
})
