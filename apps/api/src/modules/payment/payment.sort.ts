import { Prisma } from "../../../generated/prisma/client"
import { thaiText } from "../../utils/sorting"

export const paymentSort = {
  createdAt: [Prisma.sql`payment.created_at`, Prisma.sql`payment.id`],
  orderNumber: Prisma.sql`"order".number`,
  customerName: thaiText(Prisma.sql`"order".customer_name`),
  kind: Prisma.sql`payment.kind`,
  method: Prisma.sql`payment.method`,
  // ตารางแสดงยอดคืนเป็นลบ
  amount: Prisma.sql`CASE WHEN payment.kind = 'REFUND' THEN -payment.amount ELSE payment.amount END`,
  status: Prisma.sql`payment.status`,
}
