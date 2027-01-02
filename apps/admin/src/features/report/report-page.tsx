import type { ReactNode } from "react"
import type { UseQueryResult } from "@tanstack/react-query"

import { Header } from "@/components/layout/header"
import { ErrorState } from "@/components/shared/error-state"
import { OldDataNotice } from "@/components/shared/old-data-notice"
import { Skeleton } from "@/components/ui/skeleton"
import { formatThaiDateTime } from "@/lib/day"
import { isShowingOldData } from "@/lib/old-data"
import { cn } from "@/lib/utils"

import { ReportRangeFilter } from "./report-range-filter"
import { ReportTabs, type ReportPath } from "./report-tabs"
import type { ReportType } from "./report.types"

type Props<TReport> = {
  page: { name: string; path: ReportPath }
  range: ReportType.Range
  today: string
  onRangeChange: (range: ReportType.Range) => void
  query: UseQueryResult<TReport>
  /** บอกว่าตัวเลขนับอย่างไร */
  note: string
  children: (report: TReport) => ReactNode
}

export function ReportPage<TReport>(props: Props<TReport>) {
  const { page, range, today, onRangeChange, query, note, children } = props
  const { data, dataUpdatedAt, isFetching, isPlaceholderData, refetch } = query

  const renderContent = () => {
    if (!data) {
      return isFetching ? <ReportSkeleton /> : <ErrorState onRetry={() => void refetch()} />
    }
    return (
      <div
        aria-busy={isPlaceholderData}
        className={cn("space-y-4", isPlaceholderData && "opacity-50")}
      >
        {children(data)}
      </div>
    )
  }

  return (
    <div className="space-y-4 p-4">
      <Header
        title={page.name}
        filterBox={
          <div className="space-y-3">
            <ReportTabs current={page.path} range={range} today={today} />
            <ReportRangeFilter range={range} today={today} onChange={onRangeChange} />
          </div>
        }
      />
      {data && isShowingOldData(query) && (
        <OldDataNotice
          description={`ตัวเลขที่แสดงเป็นของ ${formatThaiDateTime(new Date(dataUpdatedAt).toISOString())} และอาจเปลี่ยนไปแล้ว`}
          isLoading={isFetching}
          onRetry={() => void refetch()}
        />
      )}
      {renderContent()}
      <p className="text-sm text-muted-foreground-strong">{note}</p>
    </div>
  )
}

function ReportSkeleton() {
  return (
    <div role="status" className="skeleton-delay space-y-4">
      <span className="sr-only">กำลังโหลด</span>
      <Skeleton className="h-28" />
      <Skeleton className="h-80" />
    </div>
  )
}
