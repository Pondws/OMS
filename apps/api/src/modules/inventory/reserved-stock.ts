import { prisma } from "../../lib/prisma"

/** ยอดจองต่อ SKU คือจำนวนในออเดอร์ที่ยังไม่ได้ตัดสต็อก SKU ที่ไม่มีใครจองจะไม่มีใน Map */
export const getReservedQuantities = async (skuIds: string[]) => {
  const rows = await prisma.orderItem.groupBy({
    by: ["skuId"],
    where: {
      skuId: { in: skuIds },
      order: { status: { in: ["PENDING", "CONFIRMED", "IN_PRODUCTION"] } },
    },
    _sum: { quantity: true },
  })
  return new Map(rows.map((row) => [row.skuId, row._sum.quantity ?? 0]))
}
