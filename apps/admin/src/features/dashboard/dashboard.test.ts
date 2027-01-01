import { createElement } from "react"
import { QueryClient, QueryClientProvider, type QueryKey } from "@tanstack/react-query"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import { inventoryQueries } from "@/features/inventory"
import { orderQueries, type OrderType } from "@/features/order"
import { paymentQueries } from "@/features/payment"
import { scheduleQueries } from "@/features/schedule"
import { stop } from "@/features/schedule/schedule.fixtures"
import type { Feature, RequiredLevel } from "@/lib/permissions"

import { Dashboard } from "./dashboard"

const access = vi.hoisted(() => ({ denied: [] as string[] }))

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/hooks/use-me", () => ({
  useCan: (feature: Feature, level: RequiredLevel) =>
    !access.denied.includes(`${feature}:${level}`),
}))

// 10:00 ของวันที่ 2 ตามเวลาไทย
const NOW = Date.parse("2027-01-02T03:00:00Z")
const TODAY = "2027-01-02"

const counts: OrderType.Counts = {
  all: 20,
  pending: 6,
  dueToday: 4,
  outstanding: 9,
  toReturn: 2,
  inProduction: 8,
  completed: 1,
  confirmed: 7,
  ready: 5,
  overdue: 3,
  outstandingAmount: "18665.00",
  toReturnAmount: "60.50",
}
const noOrders: OrderType.Counts = {
  ...counts,
  pending: 0,
  toReturn: 0,
  overdue: 0,
  toReturnAmount: "0.00",
}
const schedule = (orders = [stop]) => ({
  data: { orders, overdue: [] },
  meta: { total: orders.length, overdueTotal: 0 },
})

type Name = "orders" | "schedule" | "slips" | "payments" | "stock"

const keys: Record<Name, QueryKey> = {
  orders: orderQueries.counts().queryKey,
  schedule: scheduleQueries.schedule({ day: TODAY }).queryKey,
  slips: paymentQueries.counts().queryKey,
  payments: paymentQueries.list({ startDate: TODAY, endDate: TODAY, page: 1, limit: 1 }).queryKey,
  stock: inventoryQueries.counts().queryKey,
}

const loaded: Record<Name, unknown> = {
  orders: counts,
  schedule: schedule([{ ...stop, dueAt: "2027-01-02T05:30:00.000Z" }]),
  slips: { pending: 4 },
  payments: {
    data: [],
    meta: { total: 0, totalPages: 0 },
    totals: { received: "1500.00", refunded: "200.00" },
  },
  stock: { low: 3, out: 1 },
}

let client: QueryClient

const fail = (queryKey: QueryKey) =>
  client.prefetchQuery({
    queryKey,
    queryFn: () => Promise.reject(new Error("failed")),
    retry: false,
  })

/** ไม่ระบุ = ใช้ข้อมูลใน loaded ส่วน undefined = ยังไม่มีข้อมูล */
const render = (overrides: Partial<Record<Name, unknown>> = {}) => {
  for (const [name, data] of Object.entries({ ...loaded, ...overrides })) {
    if (data !== undefined) client.setQueryData(keys[name as Name], data)
  }
  return renderToStaticMarkup(
    createElement(QueryClientProvider, { client }, createElement(Dashboard)),
  ).replaceAll("&amp;", "&")
}
const textOf = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW })
  access.denied = []
  client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retryOnMount: false } },
  })
})
afterEach(() => vi.useRealTimers())

it("แสดงทุกเรื่องพร้อมจำนวน ยอดเงิน และลิงก์ไปหน้าที่กรองไว้", () => {
  const html = render()
  const text = textOf(html)

  expect(text).toContain("วันนี้ 02/01/2027")
  expect(text).toContain("เลยเวลานัด 3 ออเดอร์")
  expect(text).toContain("รอยืนยัน 6 ออเดอร์")
  expect(text).toContain("สลิปรอตรวจ 4 รายการ")
  expect(text).toContain("ต้องคืนเงิน รวม ฿60.50 2 ออเดอร์")
  expect(text).toContain("ใกล้หมดหรือหมดสต็อก เฉพาะที่เปิดขาย · หมดแล้ว 1 4 SKU")
  expect(text).toContain("ยืนยันแล้ว 7 กำลังผลิต 8 พร้อมส่งหรือรับ 5")
  expect(text).toContain("เงินที่รับวันนี้ ฿1,500 คืนเงินวันนี้ ฿200")
  expect(text).toContain("ค้างชำระ ฿18,665 จาก 9 ออเดอร์")
  expect(text).toContain("12:30 #1042")
  for (const href of [
    "/schedule",
    "/orders?view=pending",
    "/orders?view=toReturn",
    "/orders?view=outstanding",
    "/orders?status=CONFIRMED",
    "/payments?view=pending",
    `/payments?startDate=${TODAY}&endDate=${TODAY}`,
    "/orders/a",
  ]) {
    expect(html).toContain(`href="${href}"`)
  }
})

it("เรื่องที่เป็น 0 ไม่แสดง และบอกเมื่อไม่เหลือเรื่องเลย", () => {
  const some = textOf(render({ orders: noOrders, slips: { pending: 0 } }))
  expect(some).not.toContain("เลยเวลานัด")
  expect(some).not.toContain("สลิปรอตรวจ")
  expect(some).toContain("ใกล้หมดหรือหมดสต็อก")
  expect(some).not.toContain("ไม่มีเรื่องที่ต้องจัดการ")

  const none = render({ orders: noOrders, slips: { pending: 0 }, stock: { low: 0, out: 0 } })
  expect(textOf(none)).toContain("ไม่มีเรื่องที่ต้องจัดการ")
})

it("ไม่มีสิทธิ์การเงินหรือสต็อก ซ่อนส่วนนั้นโดยไม่ขึ้นว่าโหลดไม่สำเร็จ", () => {
  access.denied = ["payment:view", "inventory:view"]
  const text = textOf(render({ slips: undefined, payments: undefined, stock: undefined }))

  expect(text).not.toMatch(/สลิปรอตรวจ|เงินที่รับวันนี้|ค้างชำระ|สต็อก|ไม่สำเร็จ|กำลังโหลด/)
  expect(text).toContain("เลยเวลานัด")
  expect(text).toContain("#1042")
})

it("สร้างออเดอร์ไม่ได้ ไม่มีปุ่มสร้าง", () => {
  expect(textOf(render())).toContain("สร้างออเดอร์")
  access.denied = ["order:edit"]
  expect(textOf(render())).not.toContain("สร้างออเดอร์")
})

it("จำนวนออเดอร์โหลดไม่ได้ ส่วนอื่นยังอยู่ และไม่บอกว่าไม่มีเรื่องต้องจัดการ", async () => {
  await fail(keys.orders)
  const text = textOf(
    render({ orders: undefined, slips: { pending: 0 }, stock: { low: 0, out: 0 } }),
  )

  expect(text).toContain("โหลดเรื่องของออเดอร์ไม่สำเร็จ ลองอีกครั้ง")
  expect(text).toContain("โหลดจำนวนออเดอร์ไม่สำเร็จ")
  expect(text).toContain("โหลดยอดค้างชำระไม่สำเร็จ")
  expect(text).not.toContain("ไม่มีเรื่องที่ต้องจัดการ")
  expect(text).toContain("เงินที่รับวันนี้ ฿1,500")
  expect(text).toContain("#1042")
})

it("นัดโหลดไม่ได้ ตัวเลขยังอยู่", async () => {
  await fail(keys.schedule)
  const text = textOf(render({ schedule: undefined }))

  expect(text).toContain("โหลดนัดวันนี้ไม่สำเร็จ")
  expect(text).not.toContain("วันนี้ไม่มีนัด")
  expect(text).toContain("เลยเวลานัด 3 ออเดอร์")
})

it("โหลดใหม่ไม่ได้ ยังแสดงตัวเลขเดิมและบอกว่าเป็นของเวลาไหน", async () => {
  render()
  expect(textOf(render())).not.toContain("โหลดข้อมูลล่าสุดไม่สำเร็จ")
  vi.setSystemTime(NOW + 60_000)
  await client
    .fetchQuery({
      queryKey: keys.stock,
      queryFn: () => Promise.reject(new Error("failed")),
      retry: false,
      staleTime: 0,
    })
    .catch(() => undefined)

  const text = textOf(
    renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(Dashboard))),
  )
  expect(text).toContain("สต็อก เป็นข้อมูลของ 02/01/2027 10:00")
  expect(text).toContain("4 SKU")
})

it("ไม่มีนัดวันนี้ กับมีนัดแต่ผ่านไปแล้ว บอกต่างกัน", () => {
  expect(textOf(render({ schedule: schedule([]) }))).toContain("วันนี้ไม่มีนัด")

  const passed = { ...stop, dueAt: "2027-01-02T02:59:00.000Z" }
  expect(textOf(render({ schedule: schedule([passed]) }))).toContain("ไม่มีนัดที่เหลือของวันนี้")
})
