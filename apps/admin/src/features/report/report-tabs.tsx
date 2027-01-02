import Link from "next/link"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
    <nav aria-label="รายงาน">
      <Tabs value={current}>
        <TabsList>
          {TABS.map(({ path, label }) => (
            <TabsTrigger
              key={path}
              value={path}
              nativeButton={false}
              render={
                <Link
                  href={withQuery(path, toRangeQuery(range, today))}
                  aria-current={path === current ? "page" : undefined}
                />
              }
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </nav>
  )
}
