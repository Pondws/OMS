import { Prisma, type UserRole } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { hasPermission } from "../../permissions"
import { withLateRefunds } from "../order/late-refunds"
import { moneySummary, type MoneyFields } from "../order/order.money"
import { pendingAmountOf, type PaymentFacts } from "../payment/payment.rules"
import { CUSTOMER_NOT_FOUND } from "./lock-customer"

type Decimal = Prisma.Decimal

/** ยอดที่ยังต้องติดต่อลูกค้า คือค้างชำระ ต้องคืน หรือมีสลิปรอตรวจ ไม่มีเลยได้ null */
export const openMoneyOf = (
  order: MoneyFields & { payments: PaymentFacts[] },
): { outstanding: Decimal; amountToReturn: Decimal; pendingAmount: Decimal } | null => {
  const { outstanding, amountToReturn } = moneySummary(order)
  const pendingAmount = pendingAmountOf(order.payments)
  const isOpen = [outstanding, amountToReturn, pendingAmount].some((amount) => amount.gt(0))
  return isOpen ? { outstanding, amountToReturn, pendingAmount } : null
}

export const findOpenMoneyOrders = async (client: Prisma.TransactionClient, customerId: string) => {
  // กรองในโค้ด เพราะเขียนเงื่อนไขซ้ำเป็น SQL แล้วอาจไม่ตรงกับยอดในหน้าออเดอร์
  const orders = await client.order.findMany({
    where: { customerId },
    select: {
      id: true,
      number: true,
      status: true,
      total: true,
      receivedAmount: true,
      refundedAmount: true,
      payments: {
        where: { status: "PENDING" },
        select: { kind: true, status: true, amount: true },
      },
    },
    orderBy: { number: "asc" },
  })

  return (await withLateRefunds(client, orders)).flatMap((order) => {
    const open = openMoneyOf(order)
    if (!open) return []
    return {
      id: order.id,
      number: order.number,
      outstanding: open.outstanding.toFixed(2),
      amountToReturn: open.amountToReturn.toFixed(2),
      pendingAmount: open.pendingAmount.toFixed(2),
    }
  })
}

/** ใช้ก่อนลบลูกค้าเท่านั้น จึงต้องมีสิทธิ์ลบ และเห็นออเดอร์กับการเงินได้ */
export const getOpenMoney = async (role: UserRole, customerId: string) => {
  const isAllowed =
    hasPermission(role, "customer", "manage") &&
    hasPermission(role, "order", "view") &&
    hasPermission(role, "payment", "view")
  if (!isAllowed) throw new AppError(403, "คุณไม่มีสิทธิ์ทำรายการนี้")

  const customer = await prisma.customer.findFirst({
    where: { id: customerId, deletedAt: null },
    select: { id: true },
  })
  if (!customer) throw new AppError(404, CUSTOMER_NOT_FOUND)
  return findOpenMoneyOrders(prisma, customerId)
}
