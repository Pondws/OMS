import { createElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import { defaultPaymentFilters, normalizePaymentFilters } from "@/features/payment/payment.filters"
import { apiClient } from "@/lib/api-client"
import { parseListParams } from "@/lib/parse-list-params"

import { PaymentReport } from "./payment-report"
import { paymentReport } from "./report.fixtures"
import { reportQueries } from "./report.queries"
import type { ReportType } from "./report.types"

const url = vi.hoisted(() => ({ search: "" }))
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(url.search) }))

const RANGE = { startDate: "2026-12-04", endDate: "2026-12-05" }
const LAST_30_DAYS = { startDate: "2026-12-04", endDate: "2027-01-02" }
const ZERO = { received: "0.00", refunded: "0.00", net: "0.00" }
const emptyReport: ReportType.Payments = {
  ...paymentReport,
  current: ZERO,
  methods: paymentReport.methods.map((row) => ({ ...row, ...ZERO })),
  pending: { count: 0, amount: "0.00" },
  days: paymentReport.days.map((row) => ({ ...row, ...ZERO })),
}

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

const render = (report?: ReportType.Payments, range = RANGE) => {
  if (report) client.setQueryData(reportQueries.payments(range).queryKey, report)
  return renderToStaticMarkup(
    createElement(QueryClientProvider, { client }, createElement(PaymentReport)),
  )
}
const textOf = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")
const linksOf = (html: string) =>
  [...html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g)].map(([, href, content]) => ({
    href: href.replaceAll("&amp;", "&"),
    text: textOf(content).trim(),
  }))
const hrefOf = (html: string, text: string) =>
  linksOf(html).find((link) => link.text === text)?.href ?? ""

it("แสดงรับ คืน สุทธิ ส่วนต่าง และแยกตามวิธี", () => {
  const text = textOf(render(paymentReport))
  expect(text).toContain("รับเงิน ฿1,000.50 เพิ่มขึ้น ฿200 (25%)")
  expect(text).toContain("คืนเงิน ฿1,200.75 เพิ่มขึ้น ฿1,200.75 จากช่วงก่อน")
  expect(text).toContain("สุทธิ −฿200.25 ลดลง ฿1,000.75 (125%)")
  expect(text).toContain("เงินสด ฿1,000.50 ฿0 ฿1,000.50")
  expect(text).toContain("โอนเงิน ฿0 ฿1,200.75 −฿1,200.75")
  expect(text).toContain("05/12/2026 ฿1,000.50 ฿1,200.75 −฿200.25")
})

it("ลิงก์ของแต่ละวันเปิดรายการเงินที่กรองวันนั้น รวมวันที่ไม่มีรายการ", () => {
  const html = render(paymentReport)
  for (const [text, day] of [
    ["04/12/2026", "2026-12-04"],
    ["05/12/2026", "2026-12-05"],
  ]) {
    const { pathname, searchParams } = new URL(hrefOf(html, text), "http://localhost")
    expect(pathname).toBe("/payments")
    const filters = parseListParams(defaultPaymentFilters, Object.fromEntries(searchParams))
    expect(normalizePaymentFilters(filters)).toMatchObject({
      view: "all",
      startDate: day,
      endDate: day,
    })
  }
})

it("บอกสลิปที่รอตรวจว่ายังไม่นับ และลิงก์ไปเฉพาะช่วงนั้น", () => {
  const html = render(paymentReport)
  expect(textOf(html)).toContain("มีสลิปรอตรวจ 2 รายการ รวม ฿350 ยังไม่นับในรายงานนี้")
  expect(hrefOf(html, "ดูสลิปที่รอตรวจ")).toBe(
    "/payments?view=pending&startDate=2026-12-04&endDate=2026-12-05",
  )
  expect(textOf(render(emptyReport))).not.toContain("สลิปรอตรวจ")
})

it("แท็บเก็บช่วงวันไว้ และบอกหน้าปัจจุบัน", () => {
  const html = render(paymentReport)
  expect(hrefOf(html, "ยอดขาย")).toBe("/reports/sales?startDate=2026-12-04&endDate=2026-12-05")
  expect(html.match(/<a [^>]*aria-current="page"[^>]*>(.*?)<\/a>/)?.[1]).toBe("การเงิน")

  url.search = ""
  expect(hrefOf(render(paymentReport, LAST_30_DAYS), "ยอดขาย")).toBe("/reports/sales")
})

it("ไม่มีรายการเลยเสนอช่วงที่ยาวกว่า", () => {
  const text = textOf(render(emptyReport))
  expect(text).toContain("ไม่มีข้อมูลในช่วงนี้")
  expect(text).toContain("ดู 30 วันล่าสุด")
})

it("มีแต่สลิปที่รอตรวจ ไม่บอกว่าไม่มีข้อมูล", () => {
  const text = textOf(render({ ...emptyReport, pending: paymentReport.pending }))
  expect(text).toContain("ไม่มีรายการที่ยืนยันแล้วในช่วงนี้")
  expect(text).not.toContain("ไม่มีข้อมูลในช่วงนี้")
})

it("โหลดไม่ได้มีปุ่มลองอีกครั้ง และไม่แสดงเป็น 0", async () => {
  await client.prefetchQuery({
    queryKey: reportQueries.payments(RANGE).queryKey,
    queryFn: () => Promise.reject(new Error("failed")),
    retry: false,
  })
  const text = textOf(render())
  expect(text).toContain("โหลดข้อมูลไม่สำเร็จ")
  expect(text).toContain("ลองอีกครั้ง")
  expect(text).not.toContain("฿0")
})

it("ส่งช่วงไปที่ API และคำตอบผิดรูปแบบเป็น error", async () => {
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: { data: paymentReport } })
  const load = () =>
    new QueryClient().fetchQuery({ ...reportQueries.payments(RANGE), retry: false })
  await expect(load()).resolves.toEqual(paymentReport)
  expect(get).toHaveBeenCalledWith("/reports/payments", { params: RANGE })

  get.mockResolvedValue({ data: { data: { ...paymentReport, days: undefined } } })
  await expect(load()).rejects.toThrow()
})
