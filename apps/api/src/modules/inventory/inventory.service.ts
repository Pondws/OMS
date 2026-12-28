import { AppError } from "../../errors/app-error"
import { imageUrl } from "../../lib/image-storage"
import { prisma } from "../../lib/prisma"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { AdjustStock, GetInventory, LOW_STOCK_THRESHOLD } from "./inventory.schema"
import { inventoryDetailSelect, InventoryRow, inventorySelect } from "./inventory.select"
import { changeStock, StockChange } from "./stock"

const stockStatusOf = (stock: number) =>
  stock === 0 ? "OUT_OF_STOCK" : stock <= LOW_STOCK_THRESHOLD ? "LOW_STOCK" : "IN_STOCK"

function variantLabel(row: InventoryRow) {
  const order = new Map(row.product.options.map((o) => [o.productVariantId, o.sortOrder]))
  return [...row.values]
    .sort(
      (a, b) =>
        (order.get(a.variant.productVariantId) ?? 0) - (order.get(b.variant.productVariantId) ?? 0),
    )
    .map((v) => v.variant.name)
    .join(" / ")
}

const coverUrl = (row: InventoryRow) => {
  const cover = row.product.images[0]
  return cover ? imageUrl(cover.path) : null
}

const toInventoryItem = (row: InventoryRow) => ({
  id: row.id,
  sku: row.sku,
  stock: row.stock,
  stockStatus: stockStatusOf(row.stock),
  status: row.status,
  product: {
    id: row.product.id,
    name: row.product.name,
    coverUrl: coverUrl(row),
  },
  variantLabel: variantLabel(row),
  // lastMovedAt: row.stockMovements[0]?.createdAt ?? null,
})

const stockWhere = {
  IN_STOCK: { stock: { gt: LOW_STOCK_THRESHOLD } },
  LOW_STOCK: { stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } },
  OUT_OF_STOCK: { stock: 0 },
}

const buildInventoryWhere = (q: GetInventory) => {
  return {
    product: {
      deletedAt: null,
      ...(q.categoryId && { categoryId: q.categoryId }),
    },
    // ...(q.search && {
    //   OR: [
    //     { sku: { contains: q.search, mode: "insensitive" } },
    //     { product: { name: { contains: q.search, mode: "insensitive" } } },
    //   ],
    // }),
    ...(q.stockStatus && stockWhere[q.stockStatus]),
  }
}

export const inventoryService = {
  getAll: async (query: GetInventory) => {
    const { skip, take } = getPagination(query.page, query.limit)
    const where = buildInventoryWhere(query)

    const [data, total] = await Promise.all([
      prisma.productSku.findMany({
        where,
        select: inventorySelect,
        // sku ไม่ซ้ำกัน ลำดับจึงแน่นอนทุกหน้า
        orderBy: [{ product: { createdAt: "desc" } }, { sku: "asc" }],
        skip,
        take,
      }),

      prisma.productSku.count({ where }),
    ])

    return {
      data: data.map(toInventoryItem),
      meta: getPaginationMeta(query.page, query.limit, total),
    }
  },
  getById: async (id: string) => {
    const data = await prisma.productSku.findFirst({
      where: {
        id,
        product: { deletedAt: null },
      },
      select: inventoryDetailSelect,
    })

    if (!data) throw new AppError(404, "ไม่พบ SKU นี้")

    return {
      ...toInventoryItem(data),
      recentMovement: data.stockMovements,
      movementCount: data._count.stockMovements,
    }
  },
  adjust: async (userId: string, body: AdjustStock) => {
    const changes = {
      RESTOCK: { delta: body.quantity, reason: "RESTOCK" },
      DAMAGED: { delta: -body.quantity, reason: "DAMAGED" },
      // นับได้: ส่วนต่างจากสต็อกในฐานข้อมูล ไม่ใช้ตัวเลขที่หน้าจอเห็น (อาจเก่าแล้ว)
      COUNT: { delta: (stock) => body.quantity - stock, reason: "COUNT_CORRECTION" },
    } satisfies Record<AdjustStock["type"], Pick<StockChange, "delta" | "reason">>

    const { stock, movement } = await prisma.$transaction((tx) =>
      changeStock(tx, { skuId: body.skuId, note: body.note, userId, ...changes[body.type] }),
    )

    return { skuId: body.skuId, stock, stockStatus: stockStatusOf(stock), movement }
  },
}
