import { useNow } from "@/hooks/use-now"
import { useTableQuery } from "@/hooks/use-table-query"
import { toThaiDay } from "@/lib/day"

import { getActivePresets, getPresetRange, parseReportRange, toRangeQuery } from "./report.range"
import type { ReportType } from "./report.types"

/** ช่วงวันอยู่ใน URL ทุกรายงานจึงใช้ช่วงเดียวกันได้เมื่อเปลี่ยนแท็บ */
export function useReportRange() {
  const { queryValues, updateQuery } = useTableQuery()
  const today = toThaiDay(useNow())
  const range = parseReportRange(queryValues, today)
  const setRange = (next: ReportType.Range) => updateQuery(toRangeQuery(next, today))

  return {
    range,
    today,
    setRange,
    showLast30Days: getActivePresets(range, today).includes("days30")
      ? undefined
      : () => setRange(getPresetRange("days30", today)),
  }
}
