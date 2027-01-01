import { OrderStatus, Prisma } from "../../../generated/prisma/client"

type Decimal = Prisma.Decimal

const DEPOSIT_FROM = 500
const DEPOSIT_RATE = 0.5
const ZERO = new Prisma.Decimal(0)

export const ORDER_PAYMENT_STATUSES = ["UNPAID", "PARTIAL", "PAID", "REFUNDED"] as const
export type OrderPaymentStatus = (typeof ORDER_PAYMENT_STATUSES)[number]

export type MoneyFields = {
  status: OrderStatus
  total: Decimal
  /** ยอดที่ยืนยันแล้ว ก่อนหักยอดคืน */
  receivedAmount: Decimal
  refundedAmount: Decimal
  /** ส่วนของ refundedAmount ที่คืนหลังออเดอร์สำเร็จ หาได้จาก withLateRefunds */
  refundedAfterCompletion: Decimal
}

export const orderTotals = ({
  lines,
  discount,
  deliveryFee,
}: {
  lines: { unitPrice: Decimal; quantity: number }[]
  discount: Decimal
  deliveryFee: Decimal
}) => {
  const itemsTotal = lines.reduce(
    (sum, { unitPrice, quantity }) => sum.plus(unitPrice.times(quantity)),
    ZERO,
  )
  return { itemsTotal, total: itemsTotal.minus(discount).plus(deliveryFee) }
}

/** ตัวกรองใน order.filter.ts ใช้สูตรเดียวกันใน SQL แก้แล้วต้องแก้ทั้งสองที่ */
const paymentStatusOf = (
  total: Decimal,
  refundedAmount: Decimal,
  netReceived: Decimal,
  credited: Decimal,
): OrderPaymentStatus => {
  if (refundedAmount.gt(0) && netReceived.isZero()) return "REFUNDED"
  if (credited.gte(total)) return "PAID"
  if (credited.gt(0)) return "PARTIAL"
  return "UNPAID"
}

const depositRequiredOf = (total: Decimal) =>
  total.gte(DEPOSIT_FROM)
    ? total.times(DEPOSIT_RATE).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
    : ZERO

/** viewConditions ใน order.filter.ts ใช้สูตรเดียวกันใน SQL แก้แล้วต้องแก้ทั้งสองที่ */
export const moneySummary = ({
  status,
  total,
  receivedAmount,
  refundedAmount,
  refundedAfterCompletion,
}: MoneyFields) => {
  const netReceived = receivedAmount.minus(refundedAmount)
  // เงินที่ลูกค้าจ่ายแล้ว การคืนเงินหลังสำเร็จไม่ทำให้ลูกค้ากลับมาเป็นหนี้
  const credited = netReceived.plus(refundedAfterCompletion)
  // ออเดอร์ที่ยกเลิกไม่มีอะไรต้องจ่าย เงินที่รับไว้ทั้งหมดจึงเป็นยอดที่ต้องคืน
  const payable = status === "CANCELLED" ? ZERO : total

  return {
    paymentStatus: paymentStatusOf(total, refundedAmount, netReceived, credited),
    netReceived,
    depositRequired: depositRequiredOf(total),
    outstanding: Prisma.Decimal.max(payable.minus(credited), 0),
    amountToReturn: Prisma.Decimal.max(netReceived.minus(payable), 0),
  }
}

const CONFIRMED_STATUSES: OrderStatus[] = ["CONFIRMED", "IN_PRODUCTION", "READY"]

/** มัดจำที่ยังขาดของออเดอร์ที่ยืนยันไปแล้ว เช่น แก้แล้วยอดเพิ่ม สถานะไม่ถอยกลับ จึงต้องเตือนแทน */
export const depositMissingOf = (order: MoneyFields) => {
  if (!CONFIRMED_STATUSES.includes(order.status)) return ZERO
  const { depositRequired, netReceived } = moneySummary(order)
  return Prisma.Decimal.max(depositRequired.minus(netReceived), 0)
}
