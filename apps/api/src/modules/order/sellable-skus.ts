import { Prisma, type Status } from "../../../generated/prisma/client"
import { imageUrl } from "../../lib/image-storage"
import { prisma } from "../../lib/prisma"
import type { GetSearchOptions } from "../../shared/schemas/get-search-options"
import { containsInsensitive } from "../../utils/contains-insensitive"
import { inventorySelect } from "../inventory/inventory.select"
import { variantLabel } from "../inventory/variant-label"

type SaleState = { status: Status; deletedAt: Date | null }

/** เงื่อนไขเดียวกับ `sellableWhere` */
const isSellable = ({ product, ...sku }: SaleState & { product: SaleState }) =>
  [sku, product].every(({ status, deletedAt }) => status === "ACTIVE" && !deletedAt)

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

type SavedItem = { id: string; skuId: string | null; quantity: number }

/** ข้อมูลที่ฟอร์มแก้ไขใช้กับสินค้าที่อยู่ในออเดอร์แล้ว ใช้กับออเดอร์ที่ยังไม่ตัดสต็อกเท่านั้น */
export const getItemSales = async (items: SavedItem[]) => {
  const skuIds = items.flatMap(({ skuId }) => skuId ?? [])
  const [skus, reserved] = await Promise.all([
    prisma.productSku.findMany({
      where: { id: { in: skuIds } },
      select: {
        id: true,
        stock: true,
        status: true,
        deletedAt: true,
        product: { select: { status: true, deletedAt: true } },
      },
    }),
    getReservedQuantities(skuIds),
  ])
  const ownQuantity = (skuId: string) =>
    items.reduce((sum, item) => (item.skuId === skuId ? sum + item.quantity : sum), 0)

  return new Map(
    items.flatMap((item) => {
      const sku = skus.find(({ id }) => id === item.skuId)
      if (!sku) return []
      const sale = {
        /** สต็อกหักยอดจองของออเดอร์อื่น */
        available: sku.stock - (reserved.get(sku.id) ?? 0) + ownQuantity(sku.id),
        /** เพิ่มจำนวนได้ไม่เกินนี้ null = ไม่จำกัด */
        maxQuantity: isSellable(sku) ? null : item.quantity,
      }
      return [[item.id, sale] as const]
    }),
  )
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
