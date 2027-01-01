import { Prisma, type OrderStatus } from "../../../generated/prisma/client"

const ZERO = new Prisma.Decimal(0)

/**
 * เงินที่คืนหลังออเดอร์สำเร็จ ไม่นับเป็นหนี้ของลูกค้า ใช้ได้เฉพาะในคำสั่งที่อ่านจากตาราง "order"
 * เทียบเวลาได้ เพราะการคืนเงินและการเปลี่ยนสถานะล็อกออเดอร์ก่อน ใช้นาฬิกาของ API เหมือนกัน และสำเร็จแล้วเปลี่ยนสถานะต่อไม่ได้
 * เงื่อนไขนอกสุดทำให้อ่านรายการเงินเฉพาะออเดอร์ที่สำเร็จแล้วและเคยคืนเงิน
 */
export const REFUNDED_AFTER_COMPLETION = Prisma.sql`(
  CASE WHEN "order".status = 'COMPLETED' AND "order".refunded_amount > 0 THEN COALESCE((
    SELECT SUM(payment.amount) FROM payment
    WHERE payment.order_id = "order".id
      AND payment.kind = 'REFUND'
      AND payment.status = 'CONFIRMED'
      AND payment.created_at >= (
        SELECT MIN(order_activity.created_at) FROM order_activity
        WHERE order_activity.order_id = "order".id
          AND order_activity.type = 'STATUS_CHANGED'
          AND order_activity.to_status = 'COMPLETED'
      )
  ), 0) ELSE 0 END
)`

type LedgerRow = { id: string; status: OrderStatus; refundedAmount: Prisma.Decimal }

/** เติมยอดที่ `moneySummary` ต้องใช้แต่ไม่ได้เก็บในออเดอร์ */
export const withLateRefunds = async <T extends LedgerRow>(
  client: Prisma.TransactionClient,
  orders: T[],
) => {
  const ids = orders
    .filter(({ status, refundedAmount }) => status === "COMPLETED" && refundedAmount.gt(0))
    .map(({ id }) => id)
  const rows = ids.length
    ? await client.$queryRaw<{ id: string; amount: Prisma.Decimal }[]>`
        SELECT id, ${REFUNDED_AFTER_COMPLETION} AS amount
        FROM "order" WHERE id = ANY(${ids}::uuid[])
      `
    : []
  const amounts = new Map(rows.map(({ id, amount }) => [id, amount]))
  return orders.map((order) => ({
    ...order,
    refundedAfterCompletion: amounts.get(order.id) ?? ZERO,
  }))
}

export const withLateRefund = async <T extends LedgerRow>(
  client: Prisma.TransactionClient,
  order: T,
) => (await withLateRefunds(client, [order]))[0]
