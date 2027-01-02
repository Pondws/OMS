import { checkReason } from "@/features/payment"
import { formatOrderNumber } from "@/lib/order-ref"

import { ORDER_STATUS_TEXT } from "./order.const"
import type { OrderType } from "./order.types"

type Step = OrderType.StatusStep

export type StatusValues = { reason: string; stock: OrderType.StockChoice | "" }

const FORWARD_TEXT: Partial<Record<OrderType.Status, string>> = {
  CONFIRMED: "ยืนยันออเดอร์",
  IN_PRODUCTION: "เริ่มผลิต",
  READY: "พร้อมส่งหรือรับ",
  COMPLETED: "ส่งมอบแล้ว",
}

export const splitSteps = (steps: Step[]) => ({
  primary: steps.find(({ isPrimary }) => isPrimary),
  others: steps.filter(({ isPrimary }) => !isPrimary),
})

export const getStepText = ({ to, kind }: Pick<Step, "to" | "kind">) => {
  if (kind === "CANCEL") {
    return {
      action: "ยกเลิกออเดอร์",
      description: "ยกเลิกแล้วเปลี่ยนกลับไม่ได้ ทำได้แค่เพิ่มบันทึกและจัดการเงิน",
    }
  }
  const status = ORDER_STATUS_TEXT[to]
  return {
    action: (kind === "FORWARD" && FORWARD_TEXT[to]) || `ย้อนเป็น${status}`,
    description:
      to === "COMPLETED"
        ? "ใช้เมื่อลูกค้าได้รับของแล้ว สำเร็จแล้วเปลี่ยนกลับไม่ได้"
        : `สถานะจะเปลี่ยนเป็น "${status}"`,
  }
}

export const checkStatusForm = (
  { reason, stock }: StatusValues,
  { needs }: Pick<Step, "needs">,
) => {
  const errors: { reason?: string; stock?: string } = {}
  const reasonError = needs.includes("REASON") ? checkReason(reason) : undefined
  if (reasonError) errors.reason = reasonError
  if (needs.includes("STOCK_CHOICE") && !stock) errors.stock = "เลือกว่าจะทำอย่างไรกับของ"
  return errors
}

/** ใช้กับค่าที่ผ่าน `checkStatusForm` แล้วเท่านั้น */
export const toStatusBody = (
  { status, updatedAt }: Pick<OrderType.Detail, "status" | "updatedAt">,
  { reason, stock }: StatusValues,
  { to, needs }: Pick<Step, "to" | "needs">,
): OrderType.StatusBody => ({
  from: status,
  updatedAt,
  to,
  ...(needs.includes("REASON") && { reason: reason.trim() }),
  ...(needs.includes("STOCK_CHOICE") && stock && { stock }),
})

export const getChangedText = (number: number, to: OrderType.Status, now: OrderType.Status) => {
  const name = formatOrderNumber(number)
  const status = ORDER_STATUS_TEXT[to]
  const changed = status.endsWith("แล้ว") ? status : `${status}แล้ว`
  const done = to === "CANCELLED" ? `ยกเลิก ${name} แล้ว` : `เปลี่ยน ${name} เป็น${changed}`
  return now === to ? done : `${done} ตั้งแต่ครั้งก่อน แต่มีคนเปลี่ยนต่อ ตอนนี้เป็น${ORDER_STATUS_TEXT[now]}`
}
