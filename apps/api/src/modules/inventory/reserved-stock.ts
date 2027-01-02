import type { Prisma } from "../../../generated/prisma/client"
import { prisma } from "../../lib/prisma"

/**
 * ยอดจองต่อ SKU คือจำนวนในออเดอร์ที่ยังไม่ได้ตัดสต็อก รวมของที่เลือกในเซ็ต
 * SKU ที่ไม่มีใครจองจะไม่มีใน Map
 */
export const getReservedQuantities = async (
  skuIds: string[],
  client: Prisma.TransactionClient = prisma,
) => {
  const rows = await client.$queryRaw<{ skuId: string; quantity: number }[]>`
    SELECT line.sku_id AS "skuId", SUM(line.quantity)::int AS quantity
    FROM (
      SELECT order_id, sku_id, quantity
      FROM order_item
      WHERE sku_id = ANY(${skuIds}::uuid[])
      UNION ALL
      SELECT item.order_id, component.sku_id, item.quantity * component.quantity
      FROM order_item_component AS component
      JOIN order_item AS item ON item.id = component.item_id
      WHERE component.sku_id = ANY(${skuIds}::uuid[])
    ) AS line
    JOIN "order" ON "order".id = line.order_id
    WHERE "order".status IN ('PENDING', 'CONFIRMED', 'IN_PRODUCTION')
    GROUP BY line.sku_id
  `
  return new Map(rows.map(({ skuId, quantity }) => [skuId, quantity]))
}
