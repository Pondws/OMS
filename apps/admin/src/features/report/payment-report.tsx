"use client"

import Link from "next/link"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { ReceiptText } from "lucide-react"

import {
  TableBase,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { METHOD_TEXT } from "@/features/payment"
import { formatBaht } from "@/lib/format-money"
import { MODULE_PAGES } from "@/lib/module-pages"

import { ReportEmpty } from "./report-empty"
import { ReportFigures } from "./report-figures"
import { ReportPage } from "./report-page"
import { ReportPanel } from "./report-panel"
import {
  formatDay,
  formatNet,
  getChangeText,
  getDayPaymentsPath,
  getPendingSlipsPath,
} from "./report.display"
import { reportQueries } from "./report.queries"
import type { ReportType } from "./report.types"
import { useReportRange } from "./use-report-range"

const LINK_CLASS =
  "rounded-sm text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function PaymentReport() {
  const { range, today, setRange, showLast30Days } = useReportRange()
  const query = useQuery({ ...reportQueries.payments(range), placeholderData: keepPreviousData })

  return (
    <ReportPage
      page={MODULE_PAGES.paymentReport}
      range={range}
      today={today}
      onRangeChange={setRange}
      query={query}
      note="นับเฉพาะรายการที่ยืนยันแล้ว ตามวันที่บันทึกรายการ ไม่ใช่วันที่ตรวจสลิป ยอดย้อนหลังจึงเปลี่ยนได้เมื่อตรวจสลิปเก่าหรือยกเลิกรายการ เงินที่รับรวมมัดจำของออเดอร์ที่ยังไม่สำเร็จหรือยกเลิกแล้ว จึงไม่เท่ากับยอดขาย"
    >
      {(report) => (
        <>
          <PaymentFigures report={report} />
          {report.pending.count > 0 && <PendingSlips report={report} />}
          {hasPayments(report) ? (
            <>
              <Methods methods={report.methods} />
              <Days days={report.days} />
            </>
          ) : (
            <ReportEmpty
              title={report.pending.count > 0 ? "ไม่มีรายการที่ยืนยันแล้วในช่วงนี้" : "ไม่มีข้อมูลในช่วงนี้"}
              onShowLast30Days={showLast30Days}
            />
          )}
        </>
      )}
    </ReportPage>
  )
}

/** ดูจากสุทธิไม่ได้ รับและคืนเท่ากันก็เป็น 0 */
const hasPayments = ({ current }: ReportType.Payments) =>
  Number(current.received) > 0 || Number(current.refunded) > 0

function PaymentFigures({
  report: { current, changes, previousRange },
}: {
  report: ReportType.Payments
}) {
  const figures = [
    {
      label: "รับเงิน",
      value: formatBaht(current.received),
      change: getChangeText(changes.received, "baht"),
    },
    {
      label: "คืนเงิน",
      value: formatBaht(current.refunded),
      change: getChangeText(changes.refunded, "baht"),
    },
    {
      label: "สุทธิ",
      value: formatNet(current.net),
      change: getChangeText(changes.net, "baht"),
    },
  ]
  return <ReportFigures figures={figures} previousRange={previousRange} />
}

function PendingSlips({ report: { pending, range } }: { report: ReportType.Payments }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-warning bg-warning-soft p-4 text-sm">
      <ReceiptText className="size-5 shrink-0 text-warning" aria-hidden />
      <p className="min-w-0 flex-1">
        มีสลิปรอตรวจ {pending.count.toLocaleString()} รายการ รวม {formatBaht(pending.amount)}{" "}
        ยังไม่นับในรายงานนี้
      </p>
      <Link href={getPendingSlipsPath(range)} className={LINK_CLASS}>
        ดูสลิปที่รอตรวจ
      </Link>
    </div>
  )
}

function Methods({ methods }: { methods: ReportType.Payments["methods"] }) {
  return (
    <ReportPanel title="แยกตามวิธี">
      <TableBase>
        <AmountHeader label="วิธี" />
        <TableBody className="tabular-nums">
          {methods.map(({ method, ...amounts }) => (
            <TableRow key={method}>
              <TableCell>{METHOD_TEXT[method]}</TableCell>
              <AmountCells amounts={amounts} />
            </TableRow>
          ))}
        </TableBody>
      </TableBase>
    </ReportPanel>
  )
}

function Days({ days }: { days: ReportType.Payments["days"] }) {
  return (
    <ReportPanel title="รายวัน">
      <TableBase>
        <AmountHeader label="วันที่บันทึก" />
        <TableBody className="tabular-nums">
          {days.map(({ day, ...amounts }) => (
            <TableRow key={day}>
              <TableCell>
                <Link href={getDayPaymentsPath(day)} prefetch={false} className={LINK_CLASS}>
                  {formatDay(day)}
                </Link>
              </TableCell>
              <AmountCells amounts={amounts} />
            </TableRow>
          ))}
        </TableBody>
      </TableBase>
    </ReportPanel>
  )
}

function AmountHeader({ label }: { label: string }) {
  return (
    <TableHeader>
      <TableRow>
        <TableHead className="w-1/4">{label}</TableHead>
        <TableHead className="w-1/4 text-right">รับเงิน</TableHead>
        <TableHead className="w-1/4 text-right">คืนเงิน</TableHead>
        <TableHead className="w-1/4 text-right">สุทธิ</TableHead>
      </TableRow>
    </TableHeader>
  )
}

function AmountCells({ amounts }: { amounts: ReportType.PaymentAmounts }) {
  return (
    <>
      <TableCell className="text-right">{formatBaht(amounts.received)}</TableCell>
      <TableCell className="text-right">{formatBaht(amounts.refunded)}</TableCell>
      <TableCell className="text-right">{formatNet(amounts.net)}</TableCell>
    </>
  )
}
