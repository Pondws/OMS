import { addDays } from "date-fns"

import { isPhone } from "@/features/customer"
import { ORDER_FULFILLMENTS } from "@/features/order"
import { formatThaiDay, parseDay, toDay, toThaiDateTime } from "@/lib/day"

import type { ScheduleType } from "./schedule.types"

type Stop = ScheduleType.Stop

const weekday = new Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", weekday: "long" })

/** `day` ต้องเป็น YYYY-MM-DD ที่ตรวจแล้ว */
export const shiftDay = (day: string, days: number) => toDay(addDays(parseDay(day)!, days))

export const getDayText = (day: string, today: string) => {
  const noon = toThaiDateTime(day, "12:00")
  const nearby = [
    { offset: 0, text: "วันนี้" },
    { offset: 1, text: "พรุ่งนี้" },
    { offset: -1, text: "เมื่อวาน" },
  ].find(({ offset }) => shiftDay(today, offset) === day)
  return `${nearby?.text ?? weekday.format(new Date(noon))} ${formatThaiDay(noon)}`
}

/** คนที่ต้องติดต่อตอนส่งมอบ */
export const getContact = (stop: Stop) =>
  stop.fulfillment === "DELIVERY"
    ? { name: stop.recipientName, phone: stop.recipientPhone }
    : { name: stop.customerName, phone: stop.customerPhone }

/** null = ไม่มีที่อยู่ให้ไป ล้างข้อมูลลูกค้าแล้วทุกช่องของผู้รับเป็นข้อความ "ลบแล้ว" */
export const getAddressText = ({ fulfillment, recipientPhone, address, postalCode }: Stop) =>
  fulfillment === "DELIVERY" && address && isPhone(recipientPhone ?? "")
    ? [address, postalCode].filter(Boolean).join(" ")
    : null

export const getMapUrl = (address: string) =>
  `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: address })}`

/** ร้านที่ไม่มีจัดส่งจึงเห็นแค่รายการรับที่ร้าน แต่ถ้ามีออเดอร์จัดส่งเมื่อไรก็ขึ้นเองโดยไม่ต้องตั้งค่า */
export const splitByFulfillment = (orders: Stop[]) =>
  ORDER_FULFILLMENTS.map((fulfillment) => ({
    fulfillment,
    orders: orders.filter((order) => order.fulfillment === fulfillment),
  })).filter((group) => group.orders.length > 0)

/** API ส่งไม่เกิน 200 ออเดอร์ต่อกลุ่ม */
export const getHiddenText = (shown: number, total: number) =>
  total > shown
    ? `แสดง ${shown.toLocaleString()} จาก ${total.toLocaleString()} ออเดอร์ เรียงจากเวลานัดก่อน`
    : null
