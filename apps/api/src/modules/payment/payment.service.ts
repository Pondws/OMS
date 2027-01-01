import { Prisma, type PaymentKind, type UserRole } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { inIdOrder, sortFirst } from "../../utils/sorting"
import { nextDay } from "../../utils/thai-day"
import { withLateRefund } from "../order/late-refunds"
import { moneySummary } from "../order/order.money"
import { toImage } from "../order/order.response"
import { signImages } from "../order/sign-images"
import { PAYMENT_NOT_FOUND } from "./change-payment"
import { ledgerSelect } from "./order-ledger"
import { canCheck, COUNTED_STATUS, paymentActions } from "./payment.rules"
import type { GetPayments } from "./payment.schema"
import { paymentSort } from "./payment.sort"

const WAITING = Prisma.sql`payment.status = 'PENDING'`

/** เขียนเป็น SQL เพราะต้องเรียงตามชื่อแบบไทย และรายการยาวเกินกว่าจะดึง id ทั้งหมดมาเรียงทีหลัง */
const buildWhere = ({ view, kind, method, startDate, endDate }: GetPayments) => {
  const conditions = [view === "pending" ? WAITING : Prisma.sql`TRUE`]
  if (kind) conditions.push(Prisma.sql`payment.kind = ${kind}::payment_kind`)
  if (method) conditions.push(Prisma.sql`payment.method = ${method}::payment_method`)
  if (startDate && endDate) {
    conditions.push(
      Prisma.sql`payment.created_at >= ${startDate} AND payment.created_at < ${nextDay(endDate)}`,
    )
  }
  return Prisma.join(conditions, " AND ")
}

const count = async (where: Prisma.Sql) => {
  const [{ total }] = await prisma.$queryRaw<{ total: number }[]>`
    SELECT COUNT(*)::int AS total FROM payment WHERE ${where}
  `
  return total
}

const getTotals = async (where: Prisma.Sql) => {
  const sums = await prisma.$queryRaw<{ kind: PaymentKind; amount: Prisma.Decimal }[]>`
    SELECT kind, SUM(amount) AS amount FROM payment
    WHERE ${where} AND payment.status = ${COUNTED_STATUS}::payment_status
    GROUP BY kind
  `
  const sumOf = (kind: PaymentKind) =>
    sums.find((row) => row.kind === kind)?.amount.toFixed(2) ?? "0.00"
  return { received: sumOf("RECEIPT"), refunded: sumOf("REFUND") }
}

const findPayments = async (where: Prisma.Sql, query: GetPayments) => {
  const { skip, take } = getPagination(query.page, query.limit)
  const defaultOrder =
    query.view === "pending"
      ? // สลิปที่รอนานสุดต้องได้ตรวจก่อน
        Prisma.sql`payment.created_at, payment.id`
      : Prisma.sql`payment.created_at DESC, payment.id DESC`
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT payment.id
    FROM payment
    JOIN "order" ON "order".id = payment.order_id
    WHERE ${where}
    ORDER BY ${sortFirst(paymentSort, query.sort)} ${defaultOrder}
    LIMIT ${take} OFFSET ${skip}
  `
  const ids = rows.map(({ id }) => id)
  const payments = await prisma.payment.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      kind: true,
      method: true,
      status: true,
      amount: true,
      createdAt: true,
      order: { select: { id: true, number: true, customerName: true } },
    },
  })
  return inIdOrder(ids, payments)
}

export const paymentService = {
  getAll: async (role: UserRole, query: GetPayments) => {
    const where = buildWhere(query)

    const [payments, total, totals] = await Promise.all([
      findPayments(where, query),
      count(where),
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
  getCounts: async () => ({ pending: await count(WAITING) }),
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
    const { outstanding, netReceived } = moneySummary(await withLateRefund(prisma, order))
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
