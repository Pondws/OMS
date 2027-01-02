import Link from "next/link"

import { getViewTabClass } from "@/components/shared/view-tabs"
import { MODULE_PAGES } from "@/lib/module-pages"

import { withQuery } from "./report.display"
import { toRangeQuery } from "./report.range"
import type { ReportType } from "./report.types"

const TABS = [
  { path: MODULE_PAGES.salesReport.path, label: "ยอดขาย" },
  { path: MODULE_PAGES.paymentReport.path, label: "การเงิน" },
  { path: MODULE_PAGES.productReport.path, label: "สินค้าขายดี" },
] as const

export type ReportPath = (typeof TABS)[number]["path"]

type Props = { current: ReportPath; range: ReportType.Range; today: string }

export function ReportTabs({ current, range, today }: Props) {
  return (
    <nav aria-label="รายงาน" className="flex flex-wrap gap-1 border-b">
      {TABS.map(({ path, label }) => (
        <Link
          key={path}
          href={withQuery(path, toRangeQuery(range, today))}
          aria-current={path === current ? "page" : undefined}
          className={getViewTabClass(path === current)}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
