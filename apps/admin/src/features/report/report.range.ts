import { shiftDay, validDayRange } from "@/lib/day"

import type { ReportType } from "./report.types"

type Range = ReportType.Range

// ต้องตรงกับ report.schema.ts ของ API
export const MAX_DAYS = 366

export const RANGE_PRESETS = [
  { value: "today", label: "วันนี้" },
  { value: "week", label: "7 วัน" },
  { value: "days30", label: "30 วัน" },
  { value: "month", label: "เดือนนี้" },
] as const

type Preset = (typeof RANGE_PRESETS)[number]["value"]

export const getPresetRange = (preset: Preset, today: string): Range => {
  const startDates: Record<Preset, string> = {
    today,
    week: shiftDay(today, -6),
    days30: shiftDay(today, -29),
    month: `${today.slice(0, 7)}-01`,
  }
  return { startDate: startDates[preset], endDate: today }
}

const isSameRange = (a: Range, b: Range) => a.startDate === b.startDate && a.endDate === b.endDate

/** ต้นเดือนอาจตรงหลายตัวเลือก เช่น วันที่ 7 ทั้ง "7 วัน" และ "เดือนนี้" */
export const getActivePresets = (range: Range, today: string) =>
  RANGE_PRESETS.map(({ value }) => value).filter((preset) =>
    isSameRange(getPresetRange(preset, today), range),
  )

export const isRangeTooLong = ({ startDate, endDate }: Range) =>
  endDate >= shiftDay(startDate, MAX_DAYS)

const textOf = (value: unknown) => (typeof value === "string" ? value : "")

/** ค่าใน URL แก้เองได้ จึงคืนเฉพาะช่วงที่ API รับ */
export const parseReportRange = (query: Record<string, unknown>, today: string): Range => {
  const range = validDayRange({
    startDate: textOf(query.startDate),
    endDate: textOf(query.endDate),
  })
  return range.startDate && !isRangeTooLong(range) ? range : getPresetRange("days30", today)
}

/** ค่าเริ่มต้นไม่ใส่ใน URL หน้าที่เปิดข้ามคืนจึงเลื่อนไปวันใหม่เอง */
export const toRangeQuery = (range: Range, today: string) =>
  isSameRange(range, getPresetRange("days30", today))
    ? { startDate: undefined, endDate: undefined }
    : { startDate: range.startDate, endDate: range.endDate }
