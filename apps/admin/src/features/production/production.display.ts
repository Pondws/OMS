import { formatThaiDay, toThaiDay, toThaiTime } from "@/lib/day"

import type { ProductionType } from "./production.types"

type Ticket = ProductionType.Ticket

const DAY_MS = 24 * 60 * 60_000

export const getDueText = (dueAt: string, now: number) => {
  const time = Date.parse(dueAt)
  const day = toThaiDay(time)
  const nearby = [
    { offset: 0, text: "วันนี้" },
    { offset: 1, text: "พรุ่งนี้" },
    { offset: -1, text: "เมื่อวาน" },
  ].find(({ offset }) => toThaiDay(now + offset * DAY_MS) === day)
  return { day: nearby?.text ?? formatThaiDay(dueAt), time: toThaiTime(time) }
}

export const isLate = ({ dueAt, status }: Pick<Ticket, "dueAt" | "status">, now: number) =>
  status !== "READY" && Date.parse(dueAt) < now

export const splitByStatus = (tickets: ProductionType.ListItem[]) =>
  [
    { status: "CONFIRMED" as const, title: "รอทำ" },
    { status: "IN_PRODUCTION" as const, title: "กำลังทำ" },
  ].map((column) => ({
    ...column,
    tickets: tickets.filter(({ status }) => status === column.status),
  }))

export const getQuantityText = ({
  type,
  quantity,
}: Pick<ProductionType.Item, "type" | "quantity">) =>
  `${quantity.toLocaleString()} ${type === "SET" ? "เซ็ต" : "ชิ้น"}`

/** จำนวนที่ต้องเตรียมรวมทุกเซ็ต */
export const getPrepareText = (perSet: number, sets: number) =>
  `${(perSet * sets).toLocaleString()} ชิ้น${sets > 1 ? ` (เซ็ตละ ${perSet.toLocaleString()})` : ""}`

/** API ส่งไม่เกิน 100 ใบ */
export const getHiddenText = (shown: number, total: number) =>
  total > shown
    ? `แสดง ${shown.toLocaleString()} จาก ${total.toLocaleString()} ใบ เรียงจากใบที่ต้องเสร็จก่อน จำนวนในแต่ละคอลัมน์นับเฉพาะที่แสดง`
    : null

export const getVisibleSteps = (steps: ProductionType.Step[]) => [
  ...steps.filter(({ isPrimary, isAllowed }) => !isPrimary && isAllowed),
  ...steps.filter(({ isPrimary }) => isPrimary),
]

/**
 * สิ่งที่ครัวใช้ทำเค้กเปลี่ยนไปจากที่เห็นตอนเปิด ทุกการแก้ออเดอร์ทำให้ `editedAt` เปลี่ยน
 * ส่วนการแพ้ของลูกค้าเปลี่ยนได้โดยไม่แก้ออเดอร์
 */
export const hasContentChanged = (seen: Ticket, now: Ticket) =>
  seen.editedAt !== now.editedAt ||
  seen.customerAllergies !== now.customerAllergies ||
  seen.allergyNote !== now.allergyNote

export type Refusal = { message: string; at: number }

/** ข้อมูลที่แสดงอยู่ยังเป็นของก่อนถูกปฏิเสธ */
export const isWaitingForReload = (refusal: Refusal | null, dataUpdatedAt: number) =>
  !!refusal && dataUpdatedAt < refusal.at

/** เวอร์ชันเปลี่ยนแล้วแปลว่าสถานะที่แสดงอยู่คือคำตอบ ไม่ต้องส่งซ้ำเพื่อถาม */
export const isResultStillUnknown = (
  body: ProductionType.StatusBody | null,
  ticket: Pick<Ticket, "updatedAt">,
) => body?.updatedAt === ticket.updatedAt
