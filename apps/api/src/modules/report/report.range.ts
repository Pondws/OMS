import { addDays, daysBetween, nextDay, toThaiDay } from "../../utils/thai-day"
import type { GetReport } from "./report.schema"

const MAX_DAILY_POINTS = 31

/** ตั้งแต่ `from` ถึงก่อน `to` */
export type Period = { from: Date; to: Date }

export const reportPeriods = ({ startDate, endDate }: GetReport, now: Date) => {
  const current: Period = { from: startDate, to: nextDay(endDate) }
  const days = daysBetween(current.from, current.to)
  const previousStart = addDays(startDate, -days)
  // วันนี้ยังไม่จบ ถ้าเทียบกับวันเต็มของช่วงก่อน ยอดจะดูลดลงเสมอ
  const until = current.from <= now && now < current.to ? addDays(now, -days) : null
  const previous: Period = { from: previousStart, to: until ?? startDate }

  return {
    current,
    previous,
    range: { startDate: toThaiDay(startDate), endDate: toThaiDay(endDate) },
    previousRange: {
      startDate: toThaiDay(previousStart),
      endDate: toThaiDay(addDays(startDate, -1)),
      until,
    },
  }
}

export type SeriesUnit = "day" | "month"

/** ทุกวันหรือทุกเดือนในช่วง รวมที่ไม่มีรายการ เดือนแรกและเดือนสุดท้ายอาจไม่เต็มเดือน */
export const seriesBuckets = ({ from, to }: Period) => {
  const count = daysBetween(from, to)
  const days = Array.from({ length: count }, (_, index) => toThaiDay(addDays(from, index)))
  const unit: SeriesUnit = count <= MAX_DAILY_POINTS ? "day" : "month"
  if (unit === "day") {
    return { unit, buckets: days.map((day) => ({ key: day, startDate: day, endDate: day })) }
  }

  const months = [...new Set(days.map((day) => day.slice(0, 7)))]
  return {
    unit,
    buckets: months.map((key) => {
      const inMonth = days.filter((day) => day.startsWith(key))
      return { key, startDate: inMonth[0], endDate: inMonth[inMonth.length - 1] }
    }),
  }
}
