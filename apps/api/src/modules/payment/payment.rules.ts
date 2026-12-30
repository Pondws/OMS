import { PaymentKind, PaymentStatus, Prisma, type UserRole } from "../../../generated/prisma/client"
import { hasPermission } from "../../permissions"
import { moneySummary, type MoneyFields } from "../order/order.money"

type Decimal = Prisma.Decimal

const ZERO = new Prisma.Decimal(0)
const atLeastZero = (amount: Decimal) => Prisma.Decimal.max(amount, ZERO)

export type PaymentFacts = { kind: PaymentKind; status: PaymentStatus; amount: Decimal }

export type PaymentAction = "CONFIRM" | "REJECT" | "VOID"
export type MoneyAction = "RECEIVE" | "RECEIVE_BELOW_DEPOSIT" | "REFUND"

/**
 * สถานะเดียวที่นับเข้ายอดรับและยอดคืนของออเดอร์
 * ยอดรวมในรายการเงินใช้ค่าเดียวกัน จึงตรงกับผลรวมของออเดอร์เสมอ
 */
export const COUNTED_STATUS = PaymentStatus.CONFIRMED

/** ยอดรับที่ยังไม่มีใครตรวจ */
export const pendingAmountOf = (payments: PaymentFacts[]) =>
  payments
    .filter(({ kind, status }) => kind === "RECEIPT" && status === "PENDING")
    .reduce((sum, { amount }) => sum.plus(amount), ZERO)

export const receiptLimits = (order: MoneyFields, pendingAmount: Decimal) => {
  const { outstanding, depositRequired, netReceived } = moneySummary(order)
  return {
    /** รับเพิ่มได้ไม่เกินยอดนี้ หักรายการรอตรวจแล้ว ไม่งั้นสองคนรับเงินก้อนเดียวกันได้ */
    receivable: atLeastZero(outstanding.minus(pendingAmount)),
    /** รับน้อยกว่านี้ต้องเป็นผู้จัดการและมีเหตุผล ยืนยันออเดอร์แล้วถือว่าผ่านเรื่องมัดจำไปแล้ว */
    depositShortfall:
      order.status === "PENDING"
        ? atLeastZero(depositRequired.minus(netReceived).minus(pendingAmount))
        : ZERO,
  }
}

/** ยกเลิกรายการนี้แล้วรับสุทธิไม่ติดลบ */
export const canUndo = ({ kind, status, amount }: PaymentFacts, netReceived: Decimal) =>
  kind === "REFUND" || status === "PENDING" || netReceived.gte(amount)

export const canCheck = (role: UserRole, status: PaymentStatus) =>
  status === "PENDING" && hasPermission(role, "payment", "edit")

export const paymentActions = (
  role: UserRole,
  payment: PaymentFacts,
  netReceived: Decimal,
): PaymentAction[] => {
  const isOpen = payment.status === "PENDING" || payment.status === COUNTED_STATUS
  return [
    ...(canCheck(role, payment.status) ? (["CONFIRM", "REJECT"] as const) : []),
    ...(isOpen && canUndo(payment, netReceived) && hasPermission(role, "payment", "manage")
      ? (["VOID"] as const)
      : []),
  ]
}

export const moneyActions = (
  role: UserRole,
  { receivable, netReceived }: { receivable: Decimal; netReceived: Decimal },
): MoneyAction[] => {
  const canManage = hasPermission(role, "payment", "manage")
  return [
    ...(receivable.gt(0) && hasPermission(role, "payment", "edit") ? (["RECEIVE"] as const) : []),
    ...(receivable.gt(0) && canManage ? (["RECEIVE_BELOW_DEPOSIT"] as const) : []),
    ...(netReceived.gt(0) && canManage ? (["REFUND"] as const) : []),
  ]
}
