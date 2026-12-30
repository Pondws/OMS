// ไทยไม่มีการปรับเวลาตามฤดูกาล ทุกวันจึงยาว 24 ชั่วโมงพอดี
export const DAY_MS = 24 * 60 * 60 * 1000
const THAI_OFFSET_MS = 7 * 60 * 60 * 1000

/** 00:00 ของวันนั้นตามเวลาไทย ไม่ขึ้นกับเขตเวลาของเซิร์ฟเวอร์ */
export const startOfThaiDay = (date: Date) =>
  new Date(Math.floor((date.getTime() + THAI_OFFSET_MS) / DAY_MS) * DAY_MS - THAI_OFFSET_MS)

export const nextDay = (day: Date) => new Date(day.getTime() + DAY_MS)
