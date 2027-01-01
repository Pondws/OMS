import { useQuery } from "@tanstack/react-query"

import { inventoryQueries } from "@/features/inventory"
import { orderQueries } from "@/features/order"
import { paymentQueries } from "@/features/payment"
import { scheduleQueries } from "@/features/schedule"
import { useCan } from "@/hooks/use-me"

const REFETCH_MS = 30_000

/** ทุก query ของหน้าอยู่ที่นี่ หลายส่วนใช้จำนวนออเดอร์ชุดเดียวกันจึงแสดงตรงกันเสมอ */
export function useDashboard(today: string) {
  const canViewPayments = useCan("payment", "view")
  const canViewStock = useCan("inventory", "view")

  const orders = useQuery({ ...orderQueries.counts(), refetchInterval: REFETCH_MS })
  const schedule = useQuery(scheduleQueries.schedule({ day: today }))
  const slips = useQuery({
    ...paymentQueries.counts(),
    refetchInterval: REFETCH_MS,
    enabled: canViewPayments,
  })
  // ใช้แค่ยอดรวม ซึ่ง API คิดจากทุกหน้า
  const payments = useQuery({
    ...paymentQueries.list({ startDate: today, endDate: today, page: 1, limit: 1 }),
    refetchInterval: REFETCH_MS,
    enabled: canViewPayments,
  })
  const stock = useQuery({
    ...inventoryQueries.counts(),
    refetchInterval: REFETCH_MS,
    enabled: canViewStock,
  })

  return {
    orders,
    schedule,
    /** null = ไม่มีสิทธิ์ดู */
    slips: canViewPayments ? slips : null,
    payments: canViewPayments ? payments : null,
    stock: canViewStock ? stock : null,
  }
}

export type DashboardQueries = ReturnType<typeof useDashboard>
