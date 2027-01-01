"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { Header } from "@/components/layout/header"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { OldDataNotice } from "@/components/shared/old-data-notice"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  TableBase,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CHANNEL_TEXT } from "@/features/order"
import { useNow } from "@/hooks/use-now"
import { useTableQuery } from "@/hooks/use-table-query"
import { formatThaiDateTime, toThaiDay } from "@/lib/day"
import { formatBaht } from "@/lib/format-money"
import { MODULE_PAGES } from "@/lib/module-pages"
import { isShowingOldData } from "@/lib/old-data"
import { cn } from "@/lib/utils"

import { ReportPanel } from "./report-panel"
import { ReportRangeFilter } from "./report-range-filter"
import { getChangeText, getComparisonText } from "./report.display"
import { reportQueries } from "./report.queries"
import { getActivePresets, getPresetRange, parseReportRange, toRangeQuery } from "./report.range"
import type { ReportType } from "./report.types"
import { SalesChart } from "./sales-chart"

export function SalesReport() {
  const { queryValues, updateQuery } = useTableQuery()
  const today = toThaiDay(useNow())
  const range = parseReportRange(queryValues, today)
  const query = useQuery({ ...reportQueries.sales(range), placeholderData: keepPreviousData })
  const { data, dataUpdatedAt, isFetching, isPlaceholderData, refetch } = query

  const setRange = (next: ReportType.Range) => updateQuery(toRangeQuery(next, today))

  const renderContent = () => {
    if (!data) {
      return isFetching ? <ReportSkeleton /> : <ErrorState onRetry={() => void refetch()} />
    }
    return (
      <div
        aria-busy={isPlaceholderData}
        className={cn("space-y-4", isPlaceholderData && "opacity-50")}
      >
        <Figures report={data} />
        {data.current.orders > 0 ? (
          <SalesChart series={data.series} />
        ) : (
          <NoSales
            figures={data.current}
            onShowLonger={
              getActivePresets(range, today).includes("days30")
                ? undefined
                : () => setRange(getPresetRange("days30", today))
            }
          />
        )}
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {data.channels.length > 0 && <Channels channels={data.channels} />}
          <OtherFigures figures={data.current} />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 p-4">
      <Header
        title={MODULE_PAGES.salesReport.name}
        filterBox={<ReportRangeFilter range={range} today={today} onChange={setRange} />}
      />
      {data && isShowingOldData(query) && (
        <OldDataNotice
          description={`ตัวเลขที่แสดงเป็นของ ${formatThaiDateTime(new Date(dataUpdatedAt).toISOString())} และอาจเปลี่ยนไปแล้ว`}
          isLoading={isFetching}
          onRetry={() => void refetch()}
        />
      )}
      {renderContent()}
      <p className="text-sm text-muted-foreground-strong">
        นับออเดอร์ตามวันที่กดสำเร็จ และหักส่วนลดแล้ว ยอดขายจึงไม่เท่ากับเงินที่รับ เพราะไม่รวมค่าส่ง
        มัดจำของออเดอร์ที่ยังไม่สำเร็จ และไม่หักเงินที่คืน ราคายังไม่แยก VAT
      </p>
    </div>
  )
}

function Figures({ report: { current, changes, previousRange } }: { report: ReportType.Sales }) {
  const figures = [
    {
      label: "ยอดขาย",
      value: formatBaht(current.sales),
      change: getChangeText(changes.sales, "baht"),
    },
    {
      label: "ออเดอร์ที่สำเร็จ",
      value: current.orders.toLocaleString(),
      change: getChangeText(changes.orders, "orders"),
    },
    {
      label: "เฉลี่ยต่อออเดอร์",
      value: current.averageOrder === null ? "–" : formatBaht(current.averageOrder),
      change: getChangeText(changes.averageOrder, "baht"),
    },
    {
      label: "ส่วนลด",
      value: formatBaht(current.discount),
      change: getChangeText(changes.discount, "baht"),
    },
  ]
  return (
    <div className="space-y-2">
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {figures.map(({ label, value, change }) => (
          <div key={label} className="min-w-0 rounded-md border bg-card p-4">
            <dt className="text-sm text-muted-foreground-strong">{label}</dt>
            <dd className="text-2xl font-bold wrap-anywhere">{value}</dd>
            <dd className="text-sm">{change}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground-strong">{getComparisonText(previousRange)}</p>
    </div>
  )
}

function NoSales({
  figures: { newOrders, cancelledOrders },
  onShowLonger,
}: {
  figures: ReportType.SalesFigures
  onShowLonger?: () => void
}) {
  const hasOrders = newOrders > 0 || cancelledOrders > 0
  return (
    <div className="rounded-md border bg-card">
      <EmptyState
        title={hasOrders ? "ไม่มีออเดอร์ที่สำเร็จในช่วงนี้" : "ไม่มีข้อมูลในช่วงนี้"}
        action={
          onShowLonger && (
            <Button type="button" variant="outline" onClick={onShowLonger}>
              ดู 30 วันล่าสุด
            </Button>
          )
        }
      />
    </div>
  )
}

function Channels({ channels }: { channels: ReportType.Sales["channels"] }) {
  return (
    <ReportPanel title="ยอดขายตามช่องทาง">
      <TableBase>
        <TableHeader>
          <TableRow>
            <TableHead>ช่องทาง</TableHead>
            <TableHead className="text-right">ออเดอร์ที่สำเร็จ</TableHead>
            <TableHead className="text-right">ยอดขาย</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="tabular-nums">
          {channels.map(({ channel, orders, sales }) => (
            <TableRow key={channel}>
              <TableCell>{CHANNEL_TEXT[channel]}</TableCell>
              <TableCell className="text-right">{orders.toLocaleString()}</TableCell>
              <TableCell className="text-right">{formatBaht(sales)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </TableBase>
    </ReportPanel>
  )
}

function OtherFigures({ figures }: { figures: ReportType.SalesFigures }) {
  const rows = [
    { label: "ยอดสินค้าก่อนหักส่วนลด", value: formatBaht(figures.itemsTotal) },
    { label: "ออเดอร์ที่มีส่วนลด", value: figures.discountedOrders.toLocaleString() },
    { label: "ค่าส่ง", value: formatBaht(figures.deliveryFee) },
    { label: "ออเดอร์ใหม่", value: figures.newOrders.toLocaleString(), hint: "ตามวันที่สร้าง" },
    {
      label: "ออเดอร์ที่ยกเลิก",
      value: figures.cancelledOrders.toLocaleString(),
      hint: "ตามวันที่ยกเลิก",
    },
  ]
  return (
    <ReportPanel title="ตัวเลขอื่นในช่วงนี้">
      <dl className="divide-y text-sm">
        {rows.map(({ label, value, hint }) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
            <dt>{label}</dt>
            <dd className="text-right font-medium tabular-nums">{value}</dd>
            {hint && <dd className="w-full text-muted-foreground-strong">{hint}</dd>}
          </div>
        ))}
      </dl>
    </ReportPanel>
  )
}

function ReportSkeleton() {
  return (
    <div role="status" className="skeleton-delay space-y-4">
      <span className="sr-only">กำลังโหลด</span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((card) => (
          <Skeleton key={card} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-80" />
    </div>
  )
}
