import type { InventoryType } from "@/features/inventory"
import { ORDER_STATUS_TEXT, type OrderType } from "@/features/order"
import type { PaymentType } from "@/features/payment"
import type { ScheduleType } from "@/features/schedule"
import { formatBaht } from "@/lib/format-money"
import { toSortQuery, type Sort } from "@/lib/list-sort"
import { MODULE_PAGES } from "@/lib/module-pages"

const MAX_STOPS = 5

const withQuery = (path: string, query: Record<string, string | undefined>) =>
  `${path}?${new URLSearchParams(
    Object.entries(query).flatMap(([key, value]) => (value ? [[key, value]] : [])),
  )}`

/** หน้าสต็อกแสดง SKU ที่ปิดขายด้วย จึงให้ที่เปิดขายขึ้นก่อน แถวบนสุดจะได้เป็น SKU ที่นับไว้พอดี */
const LOW_STOCK_SORT: Sort<"status" | "stock">[] = [
  { sortBy: "status", sortDir: "asc" },
  { sortBy: "stock", sortDir: "asc" },
]

const viewPath = (view: OrderType.View) => withQuery(MODULE_PAGES.order.path, { view })

export const OUTSTANDING_PATH = viewPath("outstanding")

export const getPaymentsPath = (day: string) =>
  withQuery(MODULE_PAGES.payment.path, { startDate: day, endDate: day })

export type AttentionItem = {
  id: "overdue" | "pending" | "slips" | "toReturn" | "stock"
  label: string
  count: number
  unit: string
  detail?: string
  href: string
}

/** ไม่มีข้อมูล = ยังโหลดไม่ได้หรือไม่มีสิทธิ์ เรื่องนั้นจึงไม่อยู่ในรายการ */
export const getAttentionItems = ({
  orders,
  payments,
  stock,
}: {
  orders?: OrderType.Counts
  payments?: PaymentType.Counts
  stock?: InventoryType.Counts
}): AttentionItem[] => {
  const items: AttentionItem[] = []
  if (orders) {
    items.push(
      {
        id: "overdue",
        label: "เลยเวลานัด",
        count: orders.overdue,
        unit: "ออเดอร์",
        href: MODULE_PAGES.schedule.path,
      },
      {
        id: "pending",
        label: "รอยืนยัน",
        count: orders.pending,
        unit: "ออเดอร์",
        href: viewPath("pending"),
      },
    )
  }
  if (payments) {
    items.push({
      id: "slips",
      label: "สลิปรอตรวจ",
      count: payments.pending,
      unit: "รายการ",
      href: withQuery(MODULE_PAGES.payment.path, { view: "pending" }),
    })
  }
  if (orders) {
    items.push({
      id: "toReturn",
      label: "ต้องคืนเงิน",
      count: orders.toReturn,
      unit: "ออเดอร์",
      detail: `รวม ${formatBaht(orders.toReturnAmount)}`,
      href: viewPath("toReturn"),
    })
  }
  if (stock) {
    items.push({
      id: "stock",
      label: "ใกล้หมดหรือหมดสต็อก",
      count: stock.low + stock.out,
      unit: "SKU",
      detail: `เฉพาะที่เปิดขาย${stock.out > 0 ? ` · หมดแล้ว ${stock.out.toLocaleString()}` : ""}`,
      href: withQuery(MODULE_PAGES.inventory.path, toSortQuery(LOW_STOCK_SORT)),
    })
  }
  return items.filter(({ count }) => count > 0)
}

export const getStages = (counts: OrderType.Counts) =>
  (
    [
      ["PENDING", counts.pending],
      ["CONFIRMED", counts.confirmed],
      ["IN_PRODUCTION", counts.inProduction],
      ["READY", counts.ready],
    ] as const
  ).map(([status, count]) => ({
    status,
    label: ORDER_STATUS_TEXT[status],
    count,
    href: withQuery(MODULE_PAGES.order.path, { status }),
  }))

/** นัดที่เลยเวลาแล้วอยู่ในเรื่องที่ต้องจัดการ จึงไม่แสดงซ้ำ */
export const getNextStops = (stops: ScheduleType.Stop[], now: number) =>
  stops
    .filter(({ status, dueAt }) => status !== "COMPLETED" && Date.parse(dueAt) >= now)
    .slice(0, MAX_STOPS)
