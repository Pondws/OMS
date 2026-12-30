import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { imageUrl } from "../../lib/image-storage"
import { prisma } from "../../lib/prisma"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { AdjustStock, GetInventory, GetMovements, LOW_STOCK_THRESHOLD } from "./inventory.schema"
import {
  inventoryDetailSelect,
  InventoryRow,
  inventorySelect,
  movementListSelect,
  SkuLabelRow,
  skuLabelSelect,
} from "./inventory.select"
import { changeStock, StockChange } from "./stock"

const DAY_MS = 24 * 60 * 60 * 1000

const stockStatusOf = (stock: number) =>
  stock === 0 ? "OUT_OF_STOCK" : stock <= LOW_STOCK_THRESHOLD ? "LOW_STOCK" : "IN_STOCK"

function variantLabel(row: InventoryRow | SkuLabelRow) {
  const order = new Map(row.product.attributes.map((o) => [o.attributeId, o.sortOrder]))
  return [...row.values]
    .sort((a, b) => (order.get(a.option.attributeId) ?? 0) - (order.get(b.option.attributeId) ?? 0))
    .map((v) => v.option.name)
    .join(" / ")
}

const coverUrl = (row: InventoryRow) => {
  const cover = row.product.images[0]
  return cover ? imageUrl(cover.path) : null
}

/** SKU ขายได้ก็ต่อเมื่อสินค้าเปิดขายด้วย เพราะปิดขายสินค้าไม่ได้เปลี่ยนสถานะของ SKU */
const saleStatusOf = (row: InventoryRow) =>
  row.product.status === "ACTIVE" ? row.status : row.product.status

const toInventoryItem = (row: InventoryRow) => ({
  id: row.id,
  sku: row.sku,
  stock: row.stock,
  stockStatus: stockStatusOf(row.stock),
  status: saleStatusOf(row),
  product: {
    id: row.product.id,
    name: row.product.name,
    coverUrl: coverUrl(row),
  },
  variantLabel: variantLabel(row),
})

const stockWhere = {
  IN_STOCK: { stock: { gt: LOW_STOCK_THRESHOLD } },
  LOW_STOCK: { stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } },
  OUT_OF_STOCK: { stock: 0 },
}

const buildInventoryWhere = (q: GetInventory) => {
  return {
    deletedAt: null,
    product: {
      deletedAt: null,
      ...(q.categoryId && { categoryId: q.categoryId }),
    },
    ...(q.stockStatus && stockWhere[q.stockStatus]),
  }
}

const isSkuDeleted = (row: SkuLabelRow) => !!(row.deletedAt ?? row.product.deletedAt)

const buildMovementWhere = (q: GetMovements): Prisma.StockMovementWhereInput => ({
  skuId: q.skuId,
  reason: q.reason,
  ...(q.startDate &&
    q.endDate && {
      // ไทยไม่มีการปรับเวลาตามฤดูกาล ทุกวันจึงยาว 24 ชั่วโมงพอดี
      createdAt: { gte: q.startDate, lt: new Date(q.endDate.getTime() + DAY_MS) },
    }),
})

/** created_by_id ไม่มี foreign key ผู้ใช้จึงอาจไม่มีอยู่แล้ว */
const findUsers = async (userIds: (string | null)[]) => {
  const ids = [...new Set(userIds.filter((id) => id !== null))]
  const users = await prisma.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true },
  })
  return new Map(users.map((user) => [user.id, user]))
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
  getMovements: async (query: GetMovements) => {
    const { skip, take } = getPagination(query.page, query.limit)
    const where = buildMovementWhere(query)

    const [movements, total, filteredSku] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        select: movementListSelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      prisma.stockMovement.count({ where }),
      query.skuId
        ? prisma.productSku.findUnique({ where: { id: query.skuId }, select: skuLabelSelect })
        : null,
    ])
    const users = await findUsers(movements.map((movement) => movement.createdById))

    return {
      data: movements.map(({ sku, createdById, ...movement }) => ({
        ...movement,
        sku: { id: sku.id, code: sku.sku, isDeleted: isSkuDeleted(sku) },
        product: { id: sku.product.id, name: sku.product.name },
        variantLabel: variantLabel(sku),
        createdBy: (createdById && users.get(createdById)) || null,
      })),
      meta: getPaginationMeta(query.page, query.limit, total),
      // ส่งแยกจากแถว เพราะหน้าเว็บต้องบอกได้ว่ากรอง SKU ไหน แม้ไม่มีแถวเลย
      filteredSku: filteredSku && {
        id: filteredSku.id,
        code: filteredSku.sku,
        isDeleted: isSkuDeleted(filteredSku),
        productName: filteredSku.product.name,
        variantLabel: variantLabel(filteredSku),
      },
    }
  },
  getById: async (id: string) => {
    const data = await prisma.productSku.findFirst({
      where: {
        id,
        deletedAt: null,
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
