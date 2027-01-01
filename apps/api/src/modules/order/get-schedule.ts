import { Prisma } from "../../../generated/prisma/client"
import { prisma } from "../../lib/prisma"
import { nextDay, startOfThaiDay } from "../../utils/thai-day"
import { pendingAmountOf } from "../payment/payment.rules"
import { withLateRefunds } from "./late-refunds"
import { moneySummary } from "./order.money"
import type { GetSchedule } from "./order.schema"
import { orderScheduleSelect } from "./order.select"

const MAX_ORDERS = 200

const findOrders = async (where: Prisma.OrderWhereInput) => {
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      select: orderScheduleSelect,
      orderBy: [{ dueAt: "asc" }, { number: "asc" }],
      take: MAX_ORDERS,
    }),
    prisma.order.count({ where }),
  ])
  const withRefunds = await withLateRefunds(prisma, orders)
  return {
    orders: withRefunds.map(
      ({
        total: orderTotal,
        receivedAmount,
        refundedAmount,
        refundedAfterCompletion,
        payments,
        ...order
      }) => ({
        ...order,
        outstanding: moneySummary({
          status: order.status,
          total: orderTotal,
          receivedAmount,
          refundedAmount,
          refundedAfterCompletion,
        }).outstanding.toFixed(2),
        pendingAmount: pendingAmountOf(payments).toFixed(2),
      }),
    ),
    total,
  }
}

export const getSchedule = async ({ day }: GetSchedule) => {
  const isToday = day.getTime() === startOfThaiDay(new Date()).getTime()
  const [scheduled, overdue] = await Promise.all([
    findOrders({
      status: { not: "CANCELLED" },
      dueAt: { gte: day, lt: nextDay(day) },
    }),
    isToday
      ? findOrders({
          status: { notIn: ["COMPLETED", "CANCELLED"] },
          dueAt: { lt: day },
        })
      : { orders: [], total: 0 },
  ])
  return {
    data: { orders: scheduled.orders, overdue: overdue.orders },
    meta: { total: scheduled.total, overdueTotal: overdue.total },
  }
}
