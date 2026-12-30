import { Prisma } from "../../../generated/prisma/client"
import { thaiText } from "../../utils/sorting"
import { PAYMENT_STATUS } from "./order.filter"
import { ORDER_PAYMENT_STATUSES } from "./order.money"

export const orderSort = {
  number: Prisma.sql`number`,
  customerName: thaiText(Prisma.sql`customer_name`),
  dueAt: [Prisma.sql`due_at`, Prisma.sql`number`],
  total: Prisma.sql`total`,
  paymentStatus: Prisma.sql`array_position(${[...ORDER_PAYMENT_STATUSES]}::text[], ${PAYMENT_STATUS})`,
  status: Prisma.sql`status`,
  fulfillment: Prisma.sql`fulfillment`,
}
