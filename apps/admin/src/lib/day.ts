import { addDays, format, isValid, parse } from "date-fns"

const DAY_FORMAT = "yyyy-MM-dd"

const thaiDateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Bangkok",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

const thaiDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Bangkok",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})

/** วันที่จากปฏิทินเป็น YYYY-MM-DD ไม่ใช้ toISOString เพราะวันจะเลื่อนตามเขตเวลา */
export const toDay = (date: Date) => format(date, DAY_FORMAT)

/** ค่าใน URL แก้เองได้ จึงต้องตรวจก่อนส่งให้ปฏิทิน */
export const parseDay = (value?: string) => {
  const date = parse(value ?? "", DAY_FORMAT, new Date(0))
  return isValid(date) ? date : undefined
}

/** `day` ต้องเป็น YYYY-MM-DD ที่ตรวจแล้ว */
export const shiftDay = (day: string, days: number) => toDay(addDays(parseDay(day)!, days))

// ต้องตรงกับ thai-day.ts ของ API
const isDay = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  value >= "2000-01-01" &&
  value <= "2100-12-31" &&
  !!parseDay(value)

type DayRange = { startDate: string; endDate: string }

/** ช่วงวันจาก URL ที่ API ไม่รับได้ช่วงว่าง */
export const validDayRange = ({ startDate, endDate }: DayRange): DayRange =>
  isDay(startDate) && isDay(endDate) && startDate <= endDate
    ? { startDate, endDate }
    : { startDate: "", endDate: "" }

/** ใช้เป็น `normalize` ของตารางที่กรองตามช่วงวัน */
export const withValidDayRange = <T extends DayRange>(values: T): T => ({
  ...values,
  ...validDayRange(values),
})

export const formatThaiDateTime = (value: string) =>
  thaiDateTime.format(new Date(value)).replace(",", "")

export const formatThaiDay = (value: string) => thaiDay.format(new Date(value))

const THAI_OFFSET_MS = 7 * 60 * 60_000

/** วันตามเวลาไทยเป็น YYYY-MM-DD */
export const toThaiDay = (time: number) =>
  new Date(time + THAI_OFFSET_MS).toISOString().slice(0, 10)

/** เวลาไทยเป็น HH:mm */
export const toThaiTime = (time: number) =>
  new Date(time + THAI_OFFSET_MS).toISOString().slice(11, 16)

/** วันแบบ YYYY-MM-DD กับเวลาแบบ HH:mm ที่กรอกเป็นเวลาไทย ไม่ขึ้นกับเขตเวลาของเบราว์เซอร์ */
export const toThaiDateTime = (day: string, time: string) => `${day}T${time}:00+07:00`
