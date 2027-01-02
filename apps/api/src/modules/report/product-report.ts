import { Prisma } from "../../../generated/prisma/client"
import { prisma } from "../../lib/prisma"
import { thaiText } from "../../utils/sorting"
import { percentOf } from "./report.change"
import { reportPeriods, type Period } from "./report.range"
import type { GetReport } from "./report.schema"
import { enteredStatus } from "./report.status"

type ProductRow = {
  type: "PRODUCT" | "SET" | "CUSTOM"
  productId: string | null
  setId: string | null
  name: string | null
  isDeleted: boolean
  quantity: number
  amount: Prisma.Decimal
}

/**
 * เค้กสั่งทำรวมเป็นแถวเดียวที่ไม่มีชื่อ ส่วนเซ็ตเป็นแถวของตัวเอง ของข้างในไม่นับเป็นยอดของสินค้า
 * ห้ามส่ง order_item.name เพราะพนักงานพิมพ์ชื่อเค้กสั่งทำเองและมักมีชื่อลูกค้า
 */
const findProducts = (period: Period) => prisma.$queryRaw<ProductRow[]>`
  SELECT
    CASE item.type WHEN 'SKU' THEN 'PRODUCT' ELSE item.type::text END AS type,
    product.id AS "productId",
    product_set.id AS "setId",
    COALESCE(product.name, product_set.name) AS name,
    COALESCE(product.deleted_at, product_set.deleted_at) IS NOT NULL AS "isDeleted",
    SUM(item.quantity)::int AS quantity,
    SUM(item.unit_price * item.quantity) AS amount
  FROM order_activity AS activity
  JOIN order_item AS item ON item.order_id = activity.order_id
  LEFT JOIN product_sku AS sku ON sku.id = item.sku_id
  LEFT JOIN product ON product.id = sku.product_id
  LEFT JOIN product_set ON product_set.id = item.set_id
  WHERE ${enteredStatus("COMPLETED", period)}
  GROUP BY item.type, product.id, product_set.id
  ORDER BY
    amount DESC,
    quantity DESC,
    ${thaiText(Prisma.sql`COALESCE(product.name, product_set.name)`)} NULLS LAST,
    COALESCE(product.id, product_set.id)
`

export const getProductReport = async (query: GetReport) => {
  const { current, range } = reportPeriods(query, new Date())
  const rows = await findProducts(current)
  const itemsTotal = rows.reduce((total, { amount }) => total.plus(amount), new Prisma.Decimal(0))

  return {
    range,
    itemsTotal: itemsTotal.toFixed(2),
    rows: rows.map(({ amount, ...row }) => ({
      ...row,
      amount: amount.toFixed(2),
      share: percentOf(amount, itemsTotal),
    })),
  }
}
