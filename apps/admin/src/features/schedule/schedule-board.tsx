"use client"

import { useQuery } from "@tanstack/react-query"
import { CalendarX } from "lucide-react"

import { Header } from "@/components/layout/header"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { OldDataNotice } from "@/components/shared/old-data-notice"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { FULFILLMENT_TEXT } from "@/features/order"
import { useNow } from "@/hooks/use-now"
import { useTableQuery } from "@/hooks/use-table-query"
import { formatThaiDateTime, toThaiDay } from "@/lib/day"
import { MODULE_PAGES } from "@/lib/module-pages"
import { isShowingOldData } from "@/lib/old-data"

import { DaySwitch } from "./day-switch"
import { getHiddenText, splitByFulfillment } from "./schedule.display"
import { getEmptyText, parseScheduleParams, toScheduleQuery } from "./schedule.filters"
import { scheduleQueries } from "./schedule.queries"
import type { ScheduleType } from "./schedule.types"
import { StopCard } from "./stop-card"

const GRID = "grid items-start gap-4 md:grid-cols-2"

export function ScheduleBoard() {
  const { queryValues, updateQuery } = useTableQuery()
  const today = toThaiDay(useNow())
  const params = parseScheduleParams(queryValues, today)
  const query = useQuery(scheduleQueries.schedule(params))
  const { data, dataUpdatedAt, isFetching, refetch } = query

  const setParams = (next: ScheduleType.Params) => updateQuery(toScheduleQuery(next, today))

  const renderContent = () => {
    if (!data) {
      return isFetching ? <BoardSkeleton /> : <ErrorState onRetry={() => void refetch()} />
    }
    const { orders, overdue } = data.data
    const { title, action } = getEmptyText(params, today)
    return (
      <div className="space-y-6">
        {overdue.length > 0 && <Overdue stops={overdue} total={data.meta.overdueTotal} />}
        {orders.length > 0 ? (
          <Schedule stops={orders} total={data.meta.total} />
        ) : (
          <EmptyState
            icon={CalendarX}
            title={title}
            action={
              <Button variant="outline" onClick={() => setParams(action.params)}>
                {action.label}
              </Button>
            }
          />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4 p-4">
      <Header
        title={MODULE_PAGES.schedule.name}
        actionButton={
          <DaySwitch day={params.day} today={today} onChange={(day) => setParams({ day })} />
        }
      />

      {data && isShowingOldData(query) && (
        // ใต้แถบบน เพราะอาจเลื่อนลงไปดูนัดด้านล่างอยู่
        <div className="sticky top-16 z-10">
          <OldDataNotice
            description={`ข้อมูลที่แสดงเป็นของ ${formatThaiDateTime(new Date(dataUpdatedAt).toISOString())} นัดหรือยอดเงินอาจเปลี่ยนไปแล้ว`}
            isLoading={isFetching}
            onRetry={() => void refetch()}
          />
        </div>
      )}
      {renderContent()}
    </div>
  )
}

function HiddenNotice({ shown, total }: { shown: number; total: number }) {
  const text = getHiddenText(shown, total)
  return text && <p className="rounded-md bg-muted p-3 text-sm">{text}</p>
}

function Overdue({ stops, total }: { stops: ScheduleType.Stop[]; total: number }) {
  return (
    <section aria-labelledby="overdue-title" className="space-y-3">
      <h2 id="overdue-title" className="text-lg font-semibold text-destructive">
        เลยกำหนดจากวันก่อน <span className="tabular-nums">({total.toLocaleString()})</span>
      </h2>
      <HiddenNotice shown={stops.length} total={total} />
      <div className={GRID}>
        {stops.map((stop) => (
          <StopCard key={stop.id} stop={stop} isStandalone />
        ))}
      </div>
    </section>
  )
}

function Schedule({ stops, total }: { stops: ScheduleType.Stop[]; total: number }) {
  const groups = splitByFulfillment(stops)
  const isSplit = groups.length > 1
  return (
    <div className="space-y-3">
      <HiddenNotice shown={stops.length} total={total} />
      <div className={isSplit ? GRID : undefined}>
        {groups.map(({ fulfillment, orders }) => {
          const title = FULFILLMENT_TEXT[fulfillment]
          return (
            <section key={fulfillment} aria-label={title} className="min-w-0 space-y-3">
              <h2 className="text-lg font-semibold">
                {title} <span className="tabular-nums">({orders.length.toLocaleString()})</span>
              </h2>
              <div className={isSplit ? "space-y-3" : GRID}>
                {orders.map((order) => (
                  <StopCard key={order.id} stop={order} />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

function BoardSkeleton() {
  return (
    <div role="status" className="skeleton-delay">
      <span className="sr-only">กำลังโหลด</span>
      <div className={GRID}>
        {[0, 1, 2, 3].map((card) => (
          <Skeleton key={card} className="h-44" />
        ))}
      </div>
    </div>
  )
}
