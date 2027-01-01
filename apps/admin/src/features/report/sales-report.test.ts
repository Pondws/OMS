import { createElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { emptySalesReport, salesReport } from "./report.fixtures"
import { reportQueries } from "./report.queries"
import type { ReportType } from "./report.types"
import { SalesReport } from "./sales-report"

const url = vi.hoisted(() => ({ search: "" }))
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(url.search) }))

const RANGE = { startDate: "2026-12-04", endDate: "2026-12-05" }
const LAST_30_DAYS = { startDate: "2026-12-04", endDate: "2027-01-02" }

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

const render = (report?: ReportType.Sales, range = RANGE) => {
  if (report) client.setQueryData(reportQueries.sales(range).queryKey, report)
  return renderToStaticMarkup(
    createElement(QueryClientProvider, { client }, createElement(SalesReport)),
  )
}
const textOf = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")

it("แสดงตัวเลข ส่วนต่าง ช่องทาง และบอกว่ายอดขายไม่ใช่เงินที่รับ", () => {
  const html = render(salesReport)
  const text = textOf(html)

  expect(text).toContain("ยอดขาย ฿1,400.35 เพิ่มขึ้น ฿400 (40%)")
  expect(text).toContain("ออเดอร์ที่สำเร็จ 3 ลดลง 1 ออเดอร์ (25%)")
  expect(text).toContain("เฉลี่ยต่อออเดอร์ ฿466.78 เทียบกับช่วงก่อนไม่ได้")
  expect(text).toContain("ส่วนลด ฿100.25 เท่ากับช่วงก่อน")
  expect(text).toContain("เทียบกับ 02/12/2026 - 03/12/2026")
  expect(text).toContain("LINE 2 ฿1,300.35")
  expect(text).toContain("ค่าส่ง ฿60")
  expect(text).toContain("ออเดอร์ใหม่ 5")
  expect(text).toContain("ออเดอร์ที่ยกเลิก 2")
  expect(text).toContain("ไม่เท่ากับเงินที่รับ")
  expect(html).toContain('aria-label="05/12/2026 ยอดขาย ฿1,400.35 จาก 3 ออเดอร์"')
})

it("เข้ากราฟด้วย Tab ครั้งเดียว ไม่ต้องผ่านทุกแท่ง", () => {
  const bars = render(salesReport).match(/<button[^>]*data-slot="bar"[^>]*>/g) ?? []
  expect(bars.map((bar) => bar.match(/tabindex="(-?\d)"/i)?.[1])).toEqual(["-1", "0"])
})

it("ไม่มีข้อมูลเลยเสนอช่วงที่ยาวกว่า", () => {
  const text = textOf(render(emptySalesReport))
  expect(text).toContain("ไม่มีข้อมูลในช่วงนี้")
  expect(text).toContain("ดู 30 วันล่าสุด")
  expect(text).toContain("เฉลี่ยต่อออเดอร์ –")
})

it("มีออเดอร์ใหม่แต่ยังไม่สำเร็จ ไม่บอกว่าไม่มีข้อมูล", () => {
  const report = { ...emptySalesReport, current: { ...emptySalesReport.current, newOrders: 2 } }
  const text = textOf(render(report))
  expect(text).toContain("ไม่มีออเดอร์ที่สำเร็จในช่วงนี้")
  expect(text).not.toContain("ไม่มีข้อมูลในช่วงนี้")
  expect(text).toContain("ออเดอร์ใหม่ 2")
})

it("ช่วงใน URL ที่ผิดใช้ 30 วันล่าสุด", () => {
  url.search = "startDate=abc&endDate=2026-12-05"
  expect(textOf(render(salesReport, LAST_30_DAYS))).toContain("฿1,400.35")
})

it("โหลดไม่ได้มีปุ่มลองอีกครั้ง และไม่แสดงเป็น 0", async () => {
  await client.prefetchQuery({
    queryKey: reportQueries.sales(RANGE).queryKey,
    queryFn: () => Promise.reject(new Error("failed")),
    retry: false,
  })
  const text = textOf(render())
  expect(text).toContain("โหลดข้อมูลไม่สำเร็จ")
  expect(text).toContain("ลองอีกครั้ง")
  expect(text).not.toContain("฿0")
})

it("ส่งช่วงไปที่ API และคำตอบผิดรูปแบบเป็น error", async () => {
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: { data: salesReport } })
  const load = () => new QueryClient().fetchQuery({ ...reportQueries.sales(RANGE), retry: false })
  await expect(load()).resolves.toEqual(salesReport)
  expect(get).toHaveBeenCalledWith("/reports/sales", { params: RANGE })

  get.mockResolvedValue({ data: { data: { ...salesReport, channels: undefined } } })
  await expect(load()).rejects.toThrow()
})
