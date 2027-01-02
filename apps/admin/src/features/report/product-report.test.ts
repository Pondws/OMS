import { createElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { ProductReport } from "./product-report"
import { productReport } from "./report.fixtures"
import { reportQueries } from "./report.queries"
import type { ReportType } from "./report.types"

const url = vi.hoisted(() => ({ search: "" }))
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(url.search) }))

const RANGE = { startDate: "2026-12-04", endDate: "2026-12-05" }

let client: QueryClient

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2027-01-02T03:00:00Z") })
  url.search = new URLSearchParams(RANGE).toString()
  client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retryOnMount: false } },
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const render = (report?: ReportType.Products) => {
  if (report) client.setQueryData(reportQueries.products(RANGE).queryKey, report)
  return renderToStaticMarkup(
    createElement(QueryClientProvider, { client }, createElement(ProductReport)),
  )
}
const textOf = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")
const bodyOf = (html: string) => html.match(/<tbody[^>]*>(.*)<\/tbody>/)?.[1] ?? ""

it("แสดงอันดับ จำนวน ยอด และสัดส่วน พร้อมยอดรวมก่อนหักส่วนลด", () => {
  const text = textOf(render(productReport))
  expect(text).toContain("ยอดสินค้าก่อนหักส่วนลด ฿2,250")
  expect(text).toContain("1 เค้กสั่งทำ 1 ฿1,200 53.3%")
  expect(text).toContain("2 เค้กช็อกโกแลต 1,200 ฿700.50 31.1%")
  expect(text).toContain("3 เค้กเก่า ลบแล้ว 1 ฿349.50 15.5%")
})

it("กดได้เฉพาะสินค้าที่ยังอยู่", () => {
  const links = [
    ...bodyOf(render(productReport)).matchAll(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g),
  ]
  expect(links.map(([, href, text]) => [href, text])).toEqual([
    ["/products/product-1", "เค้กช็อกโกแลต"],
  ])
})

it("แถวเซ็ตกดไปหน้าเซ็ต และเซ็ตที่ลบแล้วกดไม่ได้", () => {
  const set = { ...productReport.rows[1], type: "SET" as const, productId: null, setId: "set-1" }
  const rows = [
    { ...set, name: "เซ็ตปีใหม่" },
    { ...set, name: "เซ็ตเก่า", setId: "set-2", isDeleted: true },
  ]
  const body = bodyOf(render({ ...productReport, rows }))
  expect([...body.matchAll(/href="([^"]*)"/g)].map(([, href]) => href)).toEqual([
    "/products/sets/set-1",
  ])
  expect(textOf(body)).toContain("เซ็ตปีใหม่ เซ็ต 1,200")
  expect(textOf(body)).toContain("เซ็ตเก่า เซ็ต · ลบแล้ว 1,200")
})

it("ยอดรวมเป็น 0 ไม่แสดงสัดส่วนเป็น 0%", () => {
  const rows = [{ ...productReport.rows[0], amount: "0.00", share: null }]
  const text = textOf(render({ ...productReport, itemsTotal: "0.00", rows }))
  expect(text).toContain("เค้กสั่งทำ 1 ฿0 –")
  expect(text).not.toContain("0%")
})

it("ไม่มีรายการบอกว่าไม่มีออเดอร์ที่สำเร็จ และเสนอช่วงที่ยาวกว่า", () => {
  const text = textOf(render({ ...productReport, itemsTotal: "0.00", rows: [] }))
  expect(text).toContain("ไม่มีออเดอร์ที่สำเร็จในช่วงนี้")
  expect(text).toContain("ดู 30 วันล่าสุด")
})

it("แท็บครบสามรายงาน และเก็บช่วงวันไว้", () => {
  const nav = render(productReport).match(/<nav.*?<\/nav>/)?.[0] ?? ""
  const query = "?startDate=2026-12-04&amp;endDate=2026-12-05"
  expect([...nav.matchAll(/href="([^"]*)"/g)].map(([, href]) => href)).toEqual([
    `/reports/sales${query}`,
    `/reports/payments${query}`,
    `/reports/products${query}`,
  ])
  expect(nav.match(/aria-current="page"[^>]*>(.*?)</)?.[1]).toBe("สินค้าขายดี")
})

it("โหลดไม่ได้มีปุ่มลองอีกครั้ง", async () => {
  await client.prefetchQuery({
    queryKey: reportQueries.products(RANGE).queryKey,
    queryFn: () => Promise.reject(new Error("failed")),
    retry: false,
  })
  const text = textOf(render())
  expect(text).toContain("โหลดข้อมูลไม่สำเร็จ")
  expect(text).toContain("ลองอีกครั้ง")
})

it("ส่งช่วงไปที่ API และคำตอบผิดรูปแบบเป็น error", async () => {
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: { data: productReport } })
  const load = () =>
    new QueryClient().fetchQuery({ ...reportQueries.products(RANGE), retry: false })
  await expect(load()).resolves.toEqual(productReport)
  expect(get).toHaveBeenCalledWith("/reports/products", { params: RANGE })

  get.mockResolvedValue({ data: { data: { ...productReport, rows: undefined } } })
  await expect(load()).rejects.toThrow()
})
