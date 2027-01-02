import { toThaiDay, toThaiTime } from "@/lib/day"
import { formatBaht } from "@/lib/format-money"
import { MODULE_PAGES } from "@/lib/module-pages"

import type { ReportType } from "./report.types"

type Unit = ReportType.Series["unit"]

/** YYYY-MM-DD เป็น DD/MM/YYYY */
export const formatDay = (day: string) => day.split("-").reverse().join("/")

const formatRange = (startDate: string, endDate: string) =>
  startDate === endDate ? formatDay(startDate) : `${formatDay(startDate)} - ${formatDay(endDate)}`

export const getComparisonText = ({ startDate, endDate, until }: ReportType.PreviousRange) => {
  if (!until) return `เทียบกับ ${formatRange(startDate, endDate)}`
  const time = Date.parse(until)
  const lastDay = toThaiDay(time)
  const ofLastDay = lastDay === startDate ? "" : " ของวันสุดท้าย"
  return `เทียบกับ ${formatRange(startDate, lastDay)} ถึง ${toThaiTime(time)} น.${ofLastDay} เพราะวันนี้ยังไม่จบ`
}

/** สุทธิติดลบได้ */
export const formatNet = (value: string) =>
  value.startsWith("-") ? `−${formatBaht(value.slice(1))}` : formatBaht(value)

export const withQuery = (path: string, query: Record<string, string | undefined>) => {
  const params = new URLSearchParams(
    Object.entries(query).flatMap(([key, value]) => (value ? [[key, value]] : [])),
  )
  return params.size > 0 ? `${path}?${params}` : path
}

export const getDayPaymentsPath = (day: string) =>
  withQuery(MODULE_PAGES.payment.path, { startDate: day, endDate: day })

export const getPendingSlipsPath = ({ startDate, endDate }: ReportType.Range) =>
  withQuery(MODULE_PAGES.payment.path, { view: "pending", startDate, endDate })

type Change = { difference: string | number; percent: number | null } | null

export const getChangeText = (change: Change, unit: "baht" | "orders") => {
  if (!change) return "เทียบกับช่วงก่อนไม่ได้"
  const { difference, percent } = change
  if (Number(difference) === 0) return "เท่ากับช่วงก่อน"

  const size = String(difference).replace("-", "")
  const amount = unit === "baht" ? formatBaht(size) : `${Number(size).toLocaleString()} ออเดอร์`
  const direction = Number(difference) > 0 ? "เพิ่มขึ้น" : "ลดลง"
  return percent === null
    ? `${direction} ${amount} จากช่วงก่อน`
    : `${direction} ${amount} (${Math.abs(percent).toLocaleString()}%)`
}

/** ระยะห่างเป็น 1, 2 หรือ 5 คูณสิบยกกำลัง ค่าบนแกนจึงเป็นเลขกลม */
export const getAxisTicks = (max: number) => {
  const rough = Math.max(max / 4, 1)
  const power = 10 ** Math.floor(Math.log10(rough))
  const ratio = rough / power
  const step = power * (ratio >= 7 ? 10 : ratio >= 3 ? 5 : ratio >= 1.4 ? 2 : 1)
  const count = Math.max(Math.ceil(max / step), 1)
  return Array.from({ length: count + 1 }, (_, index) => index * step)
}

const MAX_LABELS = 11

/** แสดงป้ายทุกกี่แท่ง เพื่อไม่ให้ป้ายชนกัน */
export const getLabelStep = (count: number) => Math.ceil(count / MAX_LABELS)

const isFullMonth = ({ startDate, endDate }: ReportType.Range) => {
  const [year, month] = endDate.split("-").map(Number)
  return (
    startDate.endsWith("-01") && Number(endDate.slice(8)) === new Date(year, month, 0).getDate()
  )
}

/** ป้ายใต้แท่ง */
export const getPointLabel = ({ startDate }: ReportType.Range, unit: Unit) => {
  const [year, month, day] = startDate.split("-")
  return unit === "day" ? `${day}/${month}` : `${month}/${year}`
}

export const getPointTitle = (range: ReportType.Range, unit: Unit) => {
  if (unit === "day") return formatDay(range.startDate)
  const label = getPointLabel(range, unit)
  if (isFullMonth(range)) return label
  const days = [...new Set([range.startDate, range.endDate])].map((day) => Number(day.slice(8)))
  return `${label} (วันที่ ${days.join("-")})`
}

export const getPointText = (point: ReportType.Point, unit: Unit) =>
  `${getPointTitle(point, unit)} ยอดขาย ${formatBaht(point.sales)} จาก ${point.orders.toLocaleString()} ออเดอร์`
