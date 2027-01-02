"use client"

import Link from "next/link"
import { keepPreviousData, useQuery } from "@tanstack/react-query"

import {
  TableBase,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatBaht } from "@/lib/format-money"
import { MODULE_PAGES } from "@/lib/module-pages"

import { ReportEmpty } from "./report-empty"
import { ReportPage } from "./report-page"
import { ReportPanel } from "./report-panel"
import { reportQueries } from "./report.queries"
import type { ReportType } from "./report.types"
import { useReportRange } from "./use-report-range"

export function ProductReport() {
  const { range, today, setRange, showLast30Days } = useReportRange()
  const query = useQuery({ ...reportQueries.products(range), placeholderData: keepPreviousData })

  return (
    <ReportPage
      page={MODULE_PAGES.productReport}
      range={range}
      today={today}
      onRangeChange={setRange}
      query={query}
      note="นับออเดอร์ตามวันที่กดสำเร็จ และรวมทุกตัวเลือกของสินค้าเดียวกัน เซ็ตนับเป็นจำนวนเซ็ต ไม่แยกตามของที่เลือก ยอดเป็นราคาก่อนหักส่วนลด เพราะส่วนลดเป็นของทั้งออเดอร์ ผลรวมจึงเท่ากับยอดสินค้าก่อนหักส่วนลดในรายงานยอดขาย"
    >
      {(report) =>
        report.rows.length > 0 ? (
          <Products report={report} />
        ) : (
          <ReportEmpty title="ไม่มีออเดอร์ที่สำเร็จในช่วงนี้" onShowLast30Days={showLast30Days} />
        )
      }
    </ReportPage>
  )
}

function Products({ report: { itemsTotal, rows } }: { report: ReportType.Products }) {
  return (
    <ReportPanel
      title="สินค้าเรียงตามยอด"
      action={
        <p className="text-sm">
          ยอดสินค้าก่อนหักส่วนลด{" "}
          <span className="text-lg font-semibold tabular-nums">{formatBaht(itemsTotal)}</span>
        </p>
      }
    >
      <TableBase>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16 text-right">อันดับ</TableHead>
            <TableHead>สินค้า</TableHead>
            <TableHead className="w-32 text-right">จำนวน</TableHead>
            <TableHead className="w-40 text-right">ยอดสินค้า</TableHead>
            <TableHead className="w-32 text-right">สัดส่วน</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="tabular-nums">
          {rows.map((row, index) => (
            <TableRow key={row.productId ?? row.setId ?? "custom"} className="relative">
              <TableCell className="text-right">{index + 1}</TableCell>
              <TableCell className="whitespace-normal wrap-anywhere">
                <ProductName row={row} />
              </TableCell>
              <TableCell className="text-right">{row.quantity.toLocaleString()}</TableCell>
              <TableCell className="text-right">{formatBaht(row.amount)}</TableCell>
              <TableCell className="text-right">
                {row.share === null ? "–" : `${row.share.toFixed(1)}%`}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </TableBase>
    </ReportPanel>
  )
}

function ProductName({ row }: { row: ReportType.ProductRow }) {
  if (row.type === "CUSTOM") return "เค้กสั่งทำ"
  const note = [row.type === "SET" && "เซ็ต", row.isDeleted && "ลบแล้ว"].filter(Boolean).join(" · ")
  return (
    <>
      {row.isDeleted ? row.name : <ProductLink row={row} />}
      {note && <span className="text-muted-foreground-strong"> {note}</span>}
    </>
  )
}

function ProductLink({ row: { productId, setId, name } }: { row: ReportType.ProductRow }) {
  return (
    <Link
      href={
        setId
          ? `${MODULE_PAGES.productSet.path}/${setId}`
          : `${MODULE_PAGES.product.path}/${productId}`
      }
      prefetch={false}
      // ลิงก์คลุมทั้งแถว จึงกดตรงไหนของแถวก็ได้
      className="text-link underline-offset-4 outline-none after:absolute after:inset-0 hover:underline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
    >
      {name}
    </Link>
  )
}
