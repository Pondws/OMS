"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import {
  TableBase,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CHANNEL_TEXT } from "@/features/order"
import { formatBaht } from "@/lib/format-money"
import { MODULE_PAGES } from "@/lib/module-pages"

import { ReportEmpty } from "./report-empty"
import { ReportFigures } from "./report-figures"
import { ReportPage } from "./report-page"
import { ReportPanel } from "./report-panel"
import { getChangeText } from "./report.display"
import { reportQueries } from "./report.queries"
import type { ReportType } from "./report.types"
import { SalesChart } from "./sales-chart"
import { useReportRange } from "./use-report-range"

export function SalesReport() {
  const { range, today, setRange, showLast30Days } = useReportRange()
  const query = useQuery({ ...reportQueries.sales(range), placeholderData: keepPreviousData })

  return (
    <ReportPage
      page={MODULE_PAGES.salesReport}
      range={range}
      today={today}
      onRangeChange={setRange}
      query={query}
      note="นับออเดอร์ตามวันที่กดสำเร็จ และหักส่วนลดแล้ว ยอดขายจึงไม่เท่ากับเงินที่รับ เพราะไม่รวมค่าส่ง มัดจำของออเดอร์ที่ยังไม่สำเร็จ และไม่หักเงินที่คืน ราคายังไม่แยก VAT"
    >
      {(report) => (
        <>
          <SalesFigures report={report} />
          {report.current.orders > 0 ? (
            <SalesChart series={report.series} />
          ) : (
            <ReportEmpty title={getEmptyTitle(report.current)} onShowLast30Days={showLast30Days} />
          )}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {report.channels.length > 0 && <Channels channels={report.channels} />}
            <OtherFigures figures={report.current} />
          </div>
        </>
      )}
    </ReportPage>
  )
}

const getEmptyTitle = ({ newOrders, cancelledOrders }: ReportType.SalesFigures) =>
  newOrders > 0 || cancelledOrders > 0 ? "ไม่มีออเดอร์ที่สำเร็จในช่วงนี้" : "ไม่มีข้อมูลในช่วงนี้"

function SalesFigures({
  report: { current, changes, previousRange },
}: {
  report: ReportType.Sales
}) {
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
  return <ReportFigures figures={figures} previousRange={previousRange} />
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
