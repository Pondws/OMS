"use client"

import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { ChefHat } from "lucide-react"

import { Header } from "@/components/layout/header"
import { EmptyState } from "@/components/shared/empty-state"
import { ViewTabs } from "@/components/shared/view-tabs"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { useTableQuery } from "@/hooks/use-table-query"
import { isShowingOldData } from "@/lib/old-data"

import { LoadError } from "./load-error"
import { LARGE_BUTTON, PRODUCTION, VIEW_TEXT } from "./production.const"
import { getHiddenText, splitByStatus } from "./production.display"
import { getEmptyText, parseProductionParams, toProductionQuery } from "./production.filters"
import { productionQueries } from "./production.queries"
import { PRODUCTION_VIEWS } from "./production.response"
import type { ProductionType } from "./production.types"
import { StaleNotice } from "./stale-notice"
import { TicketCard } from "./ticket-card"

const VIEWS = PRODUCTION_VIEWS.map((value) => ({ value, label: VIEW_TEXT[value] }))

export function ProductionBoard() {
  const { queryValues, updateQuery } = useTableQuery()
  const params = parseProductionParams(queryValues)
  const query = useQuery(productionQueries.list(params))
  const { data, dataUpdatedAt, isFetching, refetch } = query

  const setParams = (next: Partial<ProductionType.ListParams>) =>
    updateQuery(toProductionQuery({ ...params, ...next }))

  const renderContent = () => {
    if (!data) {
      return isFetching ? <BoardSkeleton /> : <LoadError onRetry={() => void refetch()} />
    }
    if (data.data.length === 0) {
      const { title, action } = getEmptyText(params)
      return (
        <EmptyState
          icon={ChefHat}
          title={title}
          action={
            action && (
              <Button
                variant="outline"
                className={LARGE_BUTTON}
                onClick={() => setParams(action.params)}
              >
                {action.label}
              </Button>
            )
          }
        />
      )
    }
    return <Board tickets={data.data} total={data.meta.total} />
  }

  return (
    <Tabs value={params.view} onValueChange={(view) => setParams({ view })} className="gap-4 p-4">
      <Header title={PRODUCTION.name} />
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <ViewTabs views={VIEWS} />
        <label className="flex min-h-12 cursor-pointer items-center gap-3 text-sm font-medium">
          <Switch
            checked={params.customOnly}
            onCheckedChange={(customOnly) => setParams({ customOnly })}
          />
          เฉพาะเค้กสั่งทำ
        </label>
      </div>

      <TabsContent value={params.view} className="space-y-4">
        {data && isShowingOldData(query) && (
          // ใต้แถบบน เพราะครัวอาจเลื่อนลงไปดูงานด้านล่างอยู่
          <div className="sticky top-16 z-10">
            <StaleNotice
              dataUpdatedAt={dataUpdatedAt}
              warning="งานอาจเพิ่ม ถูกแก้ หรือถูกยกเลิกไปแล้ว"
              isLoading={isFetching}
              onRetry={() => void refetch()}
            />
          </div>
        )}
        {renderContent()}
      </TabsContent>
    </Tabs>
  )
}

function Board({ tickets, total }: { tickets: ProductionType.ListItem[]; total: number }) {
  const hiddenText = getHiddenText(tickets.length, total)
  return (
    <>
      {hiddenText && <p className="rounded-md bg-muted p-3 text-sm">{hiddenText}</p>}
      <Columns>
        {splitByStatus(tickets).map((column) => (
          <section key={column.status} aria-label={column.title} className="min-w-0 space-y-3">
            <h2 className="text-lg font-semibold">
              {column.title}{" "}
              <span className="tabular-nums">({column.tickets.length.toLocaleString()})</span>
            </h2>
            {column.tickets.length === 0 && (
              <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground-strong">
                ไม่มีงาน
              </p>
            )}
            {column.tickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} />
            ))}
          </section>
        ))}
      </Columns>
    </>
  )
}

function Columns({ children }: { children: ReactNode }) {
  return <div className="grid items-start gap-4 md:grid-cols-2">{children}</div>
}

function BoardSkeleton() {
  return (
    <div role="status" className="skeleton-delay">
      <span className="sr-only">กำลังโหลด</span>
      <Columns>
        {[0, 1].map((column) => (
          <div key={column} className="space-y-3">
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
          </div>
        ))}
      </Columns>
    </div>
  )
}
