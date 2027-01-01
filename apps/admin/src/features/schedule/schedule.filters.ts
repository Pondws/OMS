import { validDayRange } from "@/lib/day"

import { shiftDay } from "./schedule.display"
import type { ScheduleType } from "./schedule.types"

type Params = ScheduleType.Params

/** ค่าใน URL แก้เองได้ จึงคืนเฉพาะค่าที่ API รับ */
export const parseScheduleParams = (query: Record<string, unknown>, today: string): Params => {
  const day = typeof query.day === "string" ? query.day : ""
  return { day: validDayRange({ startDate: day, endDate: day }).startDate || today }
}

/** วันนี้ไม่ใส่ใน URL หน้าที่เปิดข้ามคืนจึงเปลี่ยนเป็นวันใหม่เอง */
export const toScheduleQuery = ({ day }: Params, today: string) => ({
  day: day === today ? undefined : day,
})

export const getEmptyText = ({ day }: Params, today: string) => ({
  title: `${day === today ? "วันนี้" : "วันที่เลือก"}ไม่มีนัด`,
  action: { label: "ดูวันถัดไป", params: { day: shiftDay(day, 1) } },
})
