import type { Prisma, UserRole } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { nextDay } from "../../utils/thai-day"
import { moneySummary } from "../order/order.money"
import { toImage } from "../order/order.response"
import { signImages } from "../order/sign-images"
import { PAYMENT_NOT_FOUND } from "./change-payment"
import { ledgerSelect } from "./order-ledger"
import { canCheck, COUNTED_STATUS, paymentActions } from "./payment.rules"
import type { GetPayments } from "./payment.schema"

const WAITING = { status: "PENDING" } satisfies Prisma.PaymentWhereInput

const buildWhere = ({ view, kind, method, startDate, endDate }: GetPayments) =>
  ({
    ...(view === "pending" && WAITING),
    kind,
    method,
    ...(startDate && endDate && { createdAt: { gte: startDate, lt: nextDay(endDate) } }),
  }) satisfies Prisma.PaymentWhereInput

const getTotals = async (where: Prisma.PaymentWhereInput) => {
  const sums = await prisma.payment.groupBy({
    by: ["kind"],
    // อยู่ใน AND เพราะตัวกรองอาจมีสถานะของตัวเอง
    where: { AND: [where, { status: COUNTED_STATUS }] },
    _sum: { amount: true },
  })
  const sumOf = (kind: (typeof sums)[number]["kind"]) =>
    sums.find((row) => row.kind === kind)?._sum.amount?.toFixed(2) ?? "0.00"
  return { received: sumOf("RECEIPT"), refunded: sumOf("REFUND") }
}

export const paymentService = {
  getAll: async (role: UserRole, query: GetPayments) => {
    const { skip, take } = getPagination(query.page, query.limit)
    const where = buildWhere(query)
    // สลิปที่รอนานสุดต้องได้ตรวจก่อน
    const direction = query.view === "pending" ? "asc" : "desc"

    const [payments, total, totals] = await Promise.all([
      prisma.payment.findMany({
        where,
        select: {
          id: true,
          kind: true,
          method: true,
          status: true,
          amount: true,
          createdAt: true,
          order: { select: { id: true, number: true, customerName: true } },
        },
        orderBy: [{ createdAt: direction }, { id: direction }],
        skip,
        take,
      }),
      prisma.payment.count({ where }),
      getTotals(where),
    ])

    return {
      data: payments.map((payment) => ({
        ...payment,
        amount: payment.amount.toFixed(2),
        canCheck: canCheck(role, payment.status),
      })),
      meta: getPaginationMeta(query.page, query.limit, total),
      totals,
    }
  },
  getCounts: async () => ({ pending: await prisma.payment.count({ where: WAITING }) }),
  /** เฉพาะที่ใช้ตรวจสลิป รายละเอียดอื่นดูที่ออเดอร์ */
  getById: async (role: UserRole, id: string) => {
    const payment = await prisma.payment.findUnique({
      where: { id },
      select: {
        id: true,
        kind: true,
        status: true,
        amount: true,
        slipPath: true,
        order: { select: { ...ledgerSelect, number: true } },
      },
    })
    if (!payment) throw new AppError(404, PAYMENT_NOT_FOUND)

    const { slipPath, order } = payment
    const { outstanding, netReceived } = moneySummary(order)
    const urls = await signImages(order.id, slipPath ? [slipPath] : [])

    return {
      id: payment.id,
      status: payment.status,
      amount: payment.amount.toFixed(2),
      slip: slipPath ? toImage(slipPath, urls) : null,
      actions: paymentActions(role, payment, netReceived),
      order: { id: order.id, number: order.number, outstanding: outstanding.toFixed(2) },
    }
  },
}
