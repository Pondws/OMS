// ไทยไม่มีการปรับเวลาตามฤดูกาล ทุกวันจึงยาว 24 ชั่วโมงพอดี
const DAY_MS = 24 * 60 * 60 * 1000
const THAI_OFFSET_MS = 7 * 60 * 60 * 1000

/** 00:00 ของวันนั้นตามเวลาไทย ไม่ขึ้นกับเขตเวลาของเซิร์ฟเวอร์ */
export const startOfThaiDay = (date: Date) =>
  new Date(Math.floor((date.getTime() + THAI_OFFSET_MS) / DAY_MS) * DAY_MS - THAI_OFFSET_MS)

export const addDays = (day: Date, days: number) => new Date(day.getTime() + days * DAY_MS)

export const nextDay = (day: Date) => addDays(day, 1)

const thaiDateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Bangkok",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

/** เช่น 10/03/2026 14:00 ตามเวลาไทย แบบเดียวกับหน้าเว็บ */
export const formatThaiDateTime = (date: Date) => thaiDateTime.format(date).replace(",", "")

/** วันตามเวลาไทยเป็น YYYY-MM-DD */
export const toThaiDay = (date: Date) =>
  new Date(date.getTime() + THAI_OFFSET_MS).toISOString().slice(0, 10)

export const daysBetween = (from: Date, to: Date) =>
  Math.round((to.getTime() - from.getTime()) / DAY_MS)
