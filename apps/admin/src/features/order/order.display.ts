import type { PaymentType } from "@/features/payment"
import { formatBaht } from "@/lib/format-money"
import { satangToText, toSatang } from "@/lib/satang"

import { ACTIVITY_TEXT, ORDER_STATUS_TEXT } from "./order.const"
import type { OrderType } from "./order.types"

const isFinished = (status: OrderType.Status) => status === "COMPLETED" || status === "CANCELLED"

export const isOverdue = (
  { dueAt, status }: Pick<OrderType.ListItem, "dueAt" | "status">,
  now: number,
) => !isFinished(status) && Date.parse(dueAt) < now

const STEPS = ["PENDING", "CONFIRMED", "IN_PRODUCTION", "READY", "COMPLETED"] as const

export type OrderStep = {
  status: OrderType.Status
  state: "done" | "current" | "upcoming"
}

type StepSource = {
  status: OrderType.Status
  items: Pick<OrderType.Item, "type">[]
  activities: Pick<OrderType.Activity, "toStatus">[]
}

/** ใช้กับออเดอร์ที่ไม่ได้ยกเลิกเท่านั้น */
export const getOrderSteps = ({ status, items, activities }: StepSource): OrderStep[] => {
  // ออเดอร์ที่ไม่มีเค้กสั่งทำข้ามขั้นผลิตได้ ถ้าแสดงไว้จะดูเหมือนผลิตแล้วทั้งที่ไม่ได้ผลิต
  const hasProduction =
    status === "IN_PRODUCTION" ||
    items.some(({ type }) => type === "CUSTOM") ||
    activities.some(({ toStatus }) => toStatus === "IN_PRODUCTION")
  const steps = STEPS.filter((step) => step !== "IN_PRODUCTION" || hasProduction)
  const current = steps.findIndex((step) => step === status)

  return steps.map((step, index) => {
    const isDone = index < current || status === "COMPLETED"
    return { status: step, state: isDone ? "done" : index === current ? "current" : "upcoming" }
  })
}

/** ของตายตัวทุกชิ้นอยู่ด้วยกันในกลุ่มที่ไม่มีชื่อ */
export const getSetGroups = <TComponent extends { groupName: string | null }>(
  components: TComponent[],
) =>
  [...new Set(components.map(({ groupName }) => groupName))].map((name) => ({
    name,
    components: components.filter(({ groupName }) => groupName === name),
  }))

const getPaymentTitle = (
  type: OrderType.Activity["type"],
  { kind, method, amount }: PaymentType.Summary,
) => {
  const baht = formatBaht(amount)
  if (type === "PAYMENT_RECEIVED") {
    // ยอดของเงินโอนอาจถูกแก้ตอนตรวจสลิป ถ้าแสดงตรงนี้จะเหมือนบันทึกยอดนั้นมาตั้งแต่แรก
    return method === "CASH" ? `รับเงินสด ${baht}` : "บันทึกเงินโอน รอตรวจสลิป"
  }
  if (type === "PAYMENT_REFUNDED") return `${method === "CASH" ? "คืนเงินสด" : "คืนเงินโอน"} ${baht}`
  if (type === "PAYMENT_VOIDED") {
    return `ยกเลิกรายการ${kind === "REFUND" ? "คืนเงิน" : "รับเงิน"} ${baht}`
  }
  return `${ACTIVITY_TEXT[type]} ${baht}`
}

export const getActivityTitle = ({ type, fromStatus, toStatus, payment }: OrderType.Activity) => {
  if (payment) return getPaymentTitle(type, payment)
  return type === "STATUS_CHANGED" && fromStatus && toStatus
    ? `เปลี่ยนสถานะจาก${ORDER_STATUS_TEXT[fromStatus]}เป็น${ORDER_STATUS_TEXT[toStatus]}`
    : ACTIVITY_TEXT[type]
}

/** สิ่งที่ต้องทำเมื่อมัดจำไม่ครบ เงินโอนที่รอตรวจยังไม่นับเป็นมัดจำ */
export const getDepositAdvice = ({
  depositMissing,
  pendingAmount,
}: Pick<OrderType.Money, "depositMissing" | "pendingAmount">) => {
  const pending = toSatang(pendingAmount)
  if (pending === BigInt(0)) return "กรุณาเก็บเงินเพิ่มจากลูกค้า"

  const missing = toSatang(depositMissing) - pending
  const result =
    missing > BigInt(0) ? `ยังต้องเก็บเพิ่มอีก ${formatBaht(satangToText(missing))}` : "มัดจำจะครบ"
  return `มีสลิปรอตรวจ ${formatBaht(pendingAmount)} ถ้าผ่านแล้ว${result}`
}

export const findCancellation = (activities: OrderType.Activity[]) =>
  activities.find(({ type, toStatus }) => type === "STATUS_CHANGED" && toStatus === "CANCELLED")
