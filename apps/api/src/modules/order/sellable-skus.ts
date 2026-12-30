import { Prisma } from "../../../generated/prisma/client"
import { imageUrl } from "../../lib/image-storage"
import { prisma } from "../../lib/prisma"
import type { GetSearchOptions } from "../../shared/schemas/get-search-options"
import { containsInsensitive } from "../../utils/contains-insensitive"
import { inventorySelect } from "../inventory/inventory.select"
import { variantLabel } from "../inventory/variant-label"

const sellableWhere = ({ search }: GetSearchOptions): Prisma.ProductSkuWhereInput => ({
  status: "ACTIVE",
  deletedAt: null,
  product: { status: "ACTIVE", deletedAt: null },
  ...(search && {
    OR: [{ sku: containsInsensitive(search) }, { product: { name: containsInsensitive(search) } }],
  }),
})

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

export const getSellableSkus = async (query: GetSearchOptions) => {
  const skus = await prisma.productSku.findMany({
    where: sellableWhere(query),
    select: { ...inventorySelect, price: true },
    // sku ไม่ซ้ำกัน ลำดับจึงแน่นอน
    orderBy: [{ product: { name: "asc" } }, { sku: "asc" }],
    take: query.limit,
  })
  const reserved = await getReservedQuantities(skus.map(({ id }) => id))

  return skus.map((row) => {
    const cover = row.product.images[0]
    return {
      id: row.id,
      sku: row.sku,
      productName: row.product.name,
      variantLabel: variantLabel(row) || null,
      coverUrl: cover ? imageUrl(cover.path) : null,
      price: row.price.toFixed(2),
      stock: row.stock,
      reserved: reserved.get(row.id) ?? 0,
    }
  })
}
