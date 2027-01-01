"use client"

import { Header } from "@/components/layout/header"
import { CreateButton } from "@/components/shared/create-button"
import { OldDataNotice } from "@/components/shared/old-data-notice"
import { ORDER } from "@/features/order"
import { useCan } from "@/hooks/use-me"
import { useNow } from "@/hooks/use-now"
import { formatThaiDateTime, formatThaiDay, toThaiDay } from "@/lib/day"
import { MODULE_PAGES } from "@/lib/module-pages"
import { isShowingOldData } from "@/lib/old-data"

import { AttentionPanel } from "./attention-panel"
import { MoneyPanel } from "./money-panel"
import { StagePanel } from "./stage-panel"
import { UpcomingPanel } from "./upcoming-panel"
import { useDashboard, type DashboardQueries } from "./use-dashboard"

export function Dashboard() {
  const now = useNow()
  const today = toThaiDay(now)
  const queries = useDashboard(today)
  const { orders, schedule, slips, payments, stock } = queries
  const canCreate = useCan(ORDER.feature, "edit")

  return (
    <div className="space-y-4 p-4">
      <Header
        title={MODULE_PAGES.dashboard.name}
        actionButton={canCreate && <CreateButton config={ORDER} />}
        filterBox={
          <p className="text-muted-foreground-strong">
            วันนี้ {formatThaiDay(new Date(now).toISOString())}
          </p>
        }
      />
      <OldData queries={queries} />
      <AttentionPanel orders={orders} slips={slips} stock={stock} />
      <StagePanel orders={orders} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <UpcomingPanel schedule={schedule} now={now} />
        {payments && <MoneyPanel today={today} orders={orders} payments={payments} />}
      </div>
    </div>
  )
}

function OldData({
  queries: { orders, schedule, slips, payments, stock },
}: {
  queries: DashboardQueries
}) {
  const old = [
    { name: "ออเดอร์", query: orders },
    { name: "นัดวันนี้", query: schedule },
    { name: "สลิปรอตรวจ", query: slips },
    { name: "เงินที่รับวันนี้", query: payments },
    { name: "สต็อก", query: stock },
  ].flatMap(({ name, query }) =>
    query && query.data !== undefined && isShowingOldData(query) ? [{ name, query }] : [],
  )
  if (old.length === 0) return null

  const loadedAt = Math.min(...old.map(({ query }) => query.dataUpdatedAt))
  return (
    <div className="sticky top-16 z-10">
      <OldDataNotice
        description={`${old.map(({ name }) => name).join(", ")} เป็นข้อมูลของ ${formatThaiDateTime(new Date(loadedAt).toISOString())} และอาจเปลี่ยนไปแล้ว`}
        isLoading={old.some(({ query }) => query.isFetching)}
        onRetry={() => old.forEach(({ query }) => void query.refetch())}
      />
    </div>
  )
}
