"use client"

import { useState, type KeyboardEvent } from "react"

import { Button } from "@/components/ui/button"
import {
  TableBase,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatBaht } from "@/lib/format-money"
import { cn } from "@/lib/utils"

import { ReportPanel } from "./report-panel"
import {
  getAxisTicks,
  getLabelStep,
  getPointLabel,
  getPointText,
  getPointTitle,
} from "./report.display"
import type { ReportType } from "./report.types"

const VIEWS = [
  { value: "chart", label: "กราฟ" },
  { value: "table", label: "ตาราง" },
] as const

type Props = { series: ReportType.Series }

export function SalesChart({ series }: Props) {
  const [view, setView] = useState<(typeof VIEWS)[number]["value"]>("chart")
  const title = `ยอดขาย${series.unit === "day" ? "รายวัน" : "รายเดือน"} (บาท)`

  return (
    <ReportPanel
      title={title}
      action={
        <div role="group" aria-label="รูปแบบการแสดง" className="flex gap-1">
          {VIEWS.map(({ value, label }) => (
            <Button
              key={value}
              type="button"
              variant="ghost"
              aria-pressed={view === value}
              className={view === value ? "bg-selected text-link hover:bg-selected" : undefined}
              onClick={() => setView(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      }
    >
      {view === "chart" ? (
        // จำนวนแท่งเปลี่ยนตามช่วง แท่งที่โฟกัสอยู่จึงต้องเริ่มใหม่
        <Bars
          key={`${series.points[0]?.startDate} ${series.points.length}`}
          series={series}
          title={title}
        />
      ) : (
        <SeriesTable series={series} />
      )}
    </ReportPanel>
  )
}

const MOVES: Record<string, (index: number, last: number) => number> = {
  ArrowLeft: (index) => index - 1,
  ArrowRight: (index) => index + 1,
  Home: () => 0,
  End: (_index, last) => last,
}

function Bars({ series: { points, unit }, title }: Props & { title: string }) {
  const last = points.length - 1
  const [tabStop, setTabStop] = useState(last)
  const [active, setActive] = useState<number | null>(null)

  const ticks = getAxisTicks(Math.max(...points.map(({ sales }) => Number(sales))))
  const top = ticks[ticks.length - 1]
  const labelStep = getLabelStep(points.length)

  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === "Escape") return setActive(null)
    const next = MOVES[event.key]?.(index, last)
    if (next === undefined) return
    event.preventDefault()
    const bars = event.currentTarget.parentElement?.querySelectorAll<HTMLElement>("button")
    bars?.[Math.min(Math.max(next, 0), last)]?.focus()
  }

  return (
    <div className="flex gap-2 pt-3 text-xs text-muted-foreground-strong tabular-nums">
      <div aria-hidden className="flex h-60 flex-col-reverse justify-between text-right">
        {ticks.map((tick) => (
          <span key={tick} className="flex h-0 items-center justify-end">
            {tick.toLocaleString()}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-60">
          <div aria-hidden className="absolute inset-0 flex flex-col-reverse justify-between">
            {ticks.map((tick) => (
              <span key={tick} className="h-0 border-t" />
            ))}
          </div>
          <div
            role="group"
            aria-label={`${title} ใช้ปุ่มลูกศรเลื่อนดูทีละแท่ง`}
            className="absolute inset-0 flex"
          >
            {points.map((point, index) => (
              <button
                key={point.startDate}
                type="button"
                data-slot="bar"
                aria-label={getPointText(point, unit)}
                tabIndex={index === tabStop ? 0 : -1}
                onFocus={() => {
                  setTabStop(index)
                  setActive(index)
                }}
                onBlur={() => setActive(null)}
                onPointerEnter={() => setActive(index)}
                onPointerLeave={() => setActive(null)}
                onKeyDown={(event) => moveFocus(event, index)}
                className={cn(
                  "relative flex h-full min-w-0 flex-1 items-end justify-center rounded-sm px-px focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  index === active && "bg-muted/70",
                )}
              >
                <span
                  className="w-full max-w-6 rounded-t-sm bg-chart-1 forced-colors:bg-[CanvasText]"
                  style={{ height: `${(Number(point.sales) / top) * 100}%` }}
                />
                {index === active && (
                  <Tooltip point={point} unit={unit} isRightHalf={index > last / 2} />
                )}
              </button>
            ))}
          </div>
        </div>
        <div aria-hidden className="mt-2 flex h-5">
          {points.map((point, index) => (
            <span key={point.startDate} className="flex min-w-0 flex-1 justify-center">
              {index % labelStep === 0 && (
                <span className="whitespace-nowrap">{getPointLabel(point, unit)}</span>
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function Tooltip({
  point,
  unit,
  isRightHalf,
}: {
  point: ReportType.Point
  unit: ReportType.Series["unit"]
  isRightHalf: boolean
}) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute top-0 z-10 rounded-sm border bg-popover px-3 py-2 text-left whitespace-nowrap text-popover-foreground shadow-md",
        // ไม่ให้ล้นขอบของกราฟเมื่ออยู่แท่งริมสุด
        isRightHalf ? "right-full" : "left-full",
      )}
    >
      <span className="block text-sm font-semibold">{formatBaht(point.sales)}</span>
      <span className="block">{point.orders.toLocaleString()} ออเดอร์</span>
      <span className="block text-muted-foreground-strong">{getPointTitle(point, unit)}</span>
    </span>
  )
}

function SeriesTable({ series: { points, unit } }: Props) {
  return (
    <TableBase>
      <TableHeader>
        <TableRow>
          <TableHead>{unit === "day" ? "วันที่" : "เดือน"}</TableHead>
          <TableHead className="text-right">ออเดอร์ที่สำเร็จ</TableHead>
          <TableHead className="text-right">ยอดขาย</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="tabular-nums">
        {points.map((point) => (
          <TableRow key={point.startDate}>
            <TableCell>{getPointTitle(point, unit)}</TableCell>
            <TableCell className="text-right">{point.orders.toLocaleString()}</TableCell>
            <TableCell className="text-right">{formatBaht(point.sales)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </TableBase>
  )
}
