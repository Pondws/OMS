import { checkReason } from "@/features/payment"
import { formatThaiDateTime, toThaiDateTime, toThaiDay, toThaiTime } from "@/lib/day"
import { formatOrderNumber } from "@/lib/order-ref"

import type { OrderType } from "./order.types"

/** `day` เป็น YYYY-MM-DD และ `time` เป็น HH:mm ตามเวลาไทย ค่าว่าง = ยังไม่เลือก */
export type RescheduleValues = { day: string; time: string; reason: string }

/** นัดที่ผ่านไปแล้วใช้วันเดิมไม่ได้ จึงให้เลือกวันเอง */
export const toRescheduleValues = (dueAt: string, now: number): RescheduleValues => {
  const due = Date.parse(dueAt)
  const day = toThaiDay(due)
  return { day: day < toThaiDay(now) ? "" : day, time: toThaiTime(due), reason: "" }
}

export const isPastTime = ({ day, time }: RescheduleValues, now: number) =>
  !!day && !!time && day === toThaiDay(now) && Date.parse(toThaiDateTime(day, time)) < now

export const checkReschedule = (
  { day, time, reason }: RescheduleValues,
  dueAt: string,
  now: number,
) => {
  const errors: { day?: string; time?: string; reason?: string } = {}
  if (!day) errors.day = "กรุณาเลือกวันรับใหม่"
  else if (day < toThaiDay(now)) errors.day = "วันรับต้องไม่ก่อนวันนี้"
  if (!time) errors.time = "กรุณากรอกเวลารับ"
  if (day && time && Date.parse(toThaiDateTime(day, time)) === Date.parse(dueAt)) {
    errors.day = "วันและเวลาใหม่ตรงกับนัดเดิม"
  }
  const reasonError = checkReason(reason)
  if (reasonError) errors.reason = reasonError
  return errors
}

/** ใช้กับค่าที่ผ่าน `checkReschedule` แล้วเท่านั้น */
export const toRescheduleBody = (
  { updatedAt }: Pick<OrderType.Detail, "updatedAt">,
  { day, time, reason }: RescheduleValues,
): OrderType.RescheduleBody => ({
  updatedAt,
  dueAt: toThaiDateTime(day, time),
  reason: reason.trim(),
})

export const getRescheduledText = (number: number, sentDueAt: string, dueAt: string) => {
  const done = `เลื่อนนัด ${formatOrderNumber(number)} เป็น ${formatThaiDateTime(sentDueAt)} แล้ว`
  return Date.parse(sentDueAt) === Date.parse(dueAt)
    ? done
    : `${done} ตั้งแต่ครั้งก่อน แต่มีคนเปลี่ยนต่อ ตอนนี้นัด ${formatThaiDateTime(dueAt)}`
}
