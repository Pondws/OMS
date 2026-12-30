import { Prisma } from "../../../generated/prisma/client"
import { thaiText } from "../../utils/sorting"

/** นับออเดอร์ชุดเดียวกับ getOrderTotals ใน customer.service.ts แก้แล้วต้องแก้ทั้งสองที่ */
const ofOrders = (value: Prisma.Sql) => Prisma.sql`(
  SELECT ${value} FROM "order"
  WHERE "order".customer_id = customer.id AND "order".status <> 'CANCELLED'
)`

export const customerSort = {
  name: thaiText(Prisma.sql`customer.name`),
  phone: Prisma.sql`customer.phone`,
  email: thaiText(Prisma.sql`customer.email`),
  orderCount: ofOrders(Prisma.sql`COUNT(*)`),
  totalSpent: ofOrders(Prisma.sql`COALESCE(SUM("order".total), 0)`),
  lastOrderedAt: ofOrders(Prisma.sql`MAX("order".created_at)`),
}
