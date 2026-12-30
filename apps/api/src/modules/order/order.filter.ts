import { Prisma } from "../../../generated/prisma/client"
import { escapeLike } from "../../utils/equals-insensitive"
import { nextDay, startOfThaiDay } from "../../utils/thai-day"
import { stripPhone } from "../customer/customer.schema"
import type { GetOrders, OrderView } from "./order.schema"

// เขียนเป็น SQL เพราะเงื่อนไขของ Prisma ลบสองคอลัมน์แล้วเทียบกับอีกคอลัมน์ไม่ได้
const NET_RECEIVED = Prisma.sql`(received_amount - refunded_amount)`

/** สูตรเดียวกับ paymentStatusOf ใน order.money.ts */
export const PAYMENT_STATUS = Prisma.sql`
  CASE
    WHEN refunded_amount > 0 AND ${NET_RECEIVED} = 0 THEN 'REFUNDED'
    WHEN ${NET_RECEIVED} >= total THEN 'PAID'
    WHEN ${NET_RECEIVED} > 0 THEN 'PARTIAL'
    ELSE 'UNPAID'
  END
`

/** ใช้ทั้งกรองรายการและนับจำนวน ตัวเลขบนแท็บจึงตรงกับรายการเสมอ */
export const viewConditions = (now = new Date()): Record<OrderView, Prisma.Sql> => {
  const today = startOfThaiDay(now)
  return {
    all: Prisma.sql`TRUE`,
    pending: Prisma.sql`status = 'PENDING'`,
    dueToday: Prisma.sql`
      due_at >= ${today} AND due_at < ${nextDay(today)}
      AND status NOT IN ('COMPLETED', 'CANCELLED')
    `,
    outstanding: Prisma.sql`${NET_RECEIVED} < total AND status <> 'CANCELLED'`,
    toReturn: Prisma.sql`${NET_RECEIVED} > CASE WHEN status = 'CANCELLED' THEN 0 ELSE total END`,
    inProduction: Prisma.sql`status = 'IN_PRODUCTION'`,
    completed: Prisma.sql`status = 'COMPLETED'`,
  }
}

const searchCondition = (search: string) => {
  const conditions = [
    Prisma.sql`customer_name ILIKE ${`%${escapeLike(search)}%`}`,
    // เทียบเป็นข้อความ เพราะเลขที่พิมพ์มาอาจยาวเกินชนิด integer
    Prisma.sql`number::text = ${search.replace(/^#/, "")}`,
  ]
  const phone = stripPhone(search)
  if (/^[0-9]+$/.test(phone)) conditions.push(Prisma.sql`customer_phone LIKE ${`%${phone}%`}`)
  return Prisma.join(conditions, " OR ")
}

export const buildOrderWhere = (query: GetOrders) => {
  const conditions = [viewConditions()[query.view]]

  if (query.search) conditions.push(searchCondition(query.search))
  if (query.status) conditions.push(Prisma.sql`status = ${query.status}::order_status`)
  if (query.paymentStatus) conditions.push(Prisma.sql`${PAYMENT_STATUS} = ${query.paymentStatus}`)
  if (query.fulfillment) {
    conditions.push(Prisma.sql`fulfillment = ${query.fulfillment}::order_fulfillment`)
  }
  if (query.customerId) conditions.push(Prisma.sql`customer_id = ${query.customerId}::uuid`)
  if (query.startDate && query.endDate) {
    conditions.push(Prisma.sql`due_at >= ${query.startDate} AND due_at < ${nextDay(query.endDate)}`)
  }
  return Prisma.join(
    conditions.map((condition) => Prisma.sql`(${condition})`),
    " AND ",
  )
}
