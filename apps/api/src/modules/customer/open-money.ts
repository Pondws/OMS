import { Prisma, type UserRole } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { hasPermission } from "../../permissions"
import { moneySummary } from "../order/order.money"
import { pendingAmountOf } from "../payment/payment.rules"
import { CUSTOMER_NOT_FOUND } from "./lock-customer"

/** ออเดอร์ที่ยังต้องติดต่อลูกค้าเรื่องเงิน คือค้างชำระ ต้องคืน หรือมีสลิปรอตรวจ */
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

  return orders.flatMap(({ id, number, payments, ...money }) => {
    const { outstanding, amountToReturn } = moneySummary(money)
    const pendingAmount = pendingAmountOf(payments)
    if (![outstanding, amountToReturn, pendingAmount].some((amount) => amount.gt(0))) return []
    return {
      id,
      number,
      outstanding: outstanding.toFixed(2),
      amountToReturn: amountToReturn.toFixed(2),
      pendingAmount: pendingAmount.toFixed(2),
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
