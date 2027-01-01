import { Prisma, type UserRole } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { findUsers } from "../../lib/find-users"
import { imageUrl } from "../../lib/image-storage"
import { prisma } from "../../lib/prisma"
import { hasPermission } from "../../permissions"
import { getPagination, getPaginationMeta } from "../../utils/pagination"
import { findPage, inIdOrder, sortFirst } from "../../utils/sorting"
import { nextDay } from "../../utils/thai-day"
import { AdjustStock, GetInventory, GetMovements } from "./inventory.schema"
import {
  inventoryDetailSelect,
  InventoryRow,
  inventorySelect,
  movementListSelect,
  SkuLabelRow,
  skuLabelSelect,
} from "./inventory.select"
import { inventorySort, movementSort } from "./inventory.sort"
import { getReservedQuantities } from "./reserved-stock"
import { changeStock, StockChange } from "./stock"
import { LOW_STOCK_THRESHOLD } from "./stock-status"
import { variantLabel } from "./variant-label"

const stockStatusOf = (stock: number) =>
  stock === 0 ? "OUT_OF_STOCK" : stock <= LOW_STOCK_THRESHOLD ? "LOW_STOCK" : "IN_STOCK"

const coverUrl = (row: InventoryRow) => {
  const cover = row.product.images[0]
  return cover ? imageUrl(cover.path) : null
}

/**
 * SKU ขายได้ก็ต่อเมื่อสินค้าเปิดขายด้วย เพราะปิดขายสินค้าไม่ได้เปลี่ยนสถานะของ SKU
 * inventory.sort.ts ใช้กฎเดียวกันใน SQL แก้แล้วต้องแก้ทั้งสองที่
 */
const saleStatusOf = (row: InventoryRow) =>
  row.product.status === "ACTIVE" ? row.status : row.product.status

const toInventoryItem = (row: InventoryRow, reserved: Map<string | null, number>) => ({
  id: row.id,
  sku: row.sku,
  stock: row.stock,
  /** จำนวนในออเดอร์ที่ยังไม่ได้ตัดสต็อก มากกว่าสต็อกได้ */
  reserved: reserved.get(row.id) ?? 0,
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

/** inventory.sort.ts ใช้กฎเดียวกันใน SQL แก้แล้วต้องแก้ทั้งสองที่ */
const isSkuDeleted = (row: SkuLabelRow) => !!(row.deletedAt ?? row.product.deletedAt)

/** กฎเดียวกับ saleStatusOf */
const ON_SALE = {
  status: "ACTIVE",
  deletedAt: null,
  product: { status: "ACTIVE", deletedAt: null },
} satisfies Prisma.ProductSkuWhereInput

type FromOrder = { note: string | null; order: { id: string; number: number } | null }

/** หมายเหตุของรายการที่มาจากออเดอร์มีเลขออเดอร์ คนที่ไม่เห็นออเดอร์จึงต้องไม่ได้ทั้งสองช่อง */
const hideOrder = <T extends FromOrder>(role: UserRole, movement: T): T =>
  movement.order && !hasPermission(role, "order", "view")
    ? { ...movement, note: null, order: null }
    : movement

/** เขียนเป็น SQL เพราะต้องเรียงตามชื่อแบบไทย และประวัติยาวเกินกว่าจะดึง id ทั้งหมดมาเรียงทีหลัง */
const buildMovementWhere = (q: GetMovements) => {
  const conditions = [Prisma.sql`TRUE`]
  if (q.skuId) conditions.push(Prisma.sql`movement.sku_id = ${q.skuId}::uuid`)
  if (q.reason) conditions.push(Prisma.sql`movement.reason = ${q.reason}::stock_movement_reason`)
  if (q.startDate && q.endDate) {
    conditions.push(
      Prisma.sql`movement.created_at >= ${q.startDate} AND movement.created_at < ${nextDay(q.endDate)}`,
    )
  }
  return Prisma.join(conditions, " AND ")
}

const findMovements = async (where: Prisma.Sql, query: GetMovements) => {
  const { skip, take } = getPagination(query.page, query.limit)
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT movement.id
    FROM stock_movement AS movement
    JOIN product_sku ON product_sku.id = movement.sku_id
    JOIN product ON product.id = product_sku.product_id
    LEFT JOIN "user" AS creator ON creator.id = movement.created_by_id
    WHERE ${where}
    ORDER BY ${sortFirst(movementSort, query.sort)} movement.created_at DESC, movement.id DESC
    LIMIT ${take} OFFSET ${skip}
  `
  const ids = rows.map(({ id }) => id)
  return inIdOrder(
    ids,
    await prisma.stockMovement.findMany({ where: { id: { in: ids } }, select: movementListSelect }),
  )
}

const countMovements = async (where: Prisma.Sql) => {
  const [{ total }] = await prisma.$queryRaw<{ total: number }[]>`
    SELECT COUNT(*)::int AS total FROM stock_movement AS movement WHERE ${where}
  `
  return total
}

const DEFAULT_ORDER = [
  { product: { createdAt: "desc" } },
  // sku ไม่ซ้ำกัน ลำดับจึงแน่นอนทุกหน้า
  { sku: "asc" },
] satisfies Prisma.ProductSkuOrderByWithRelationInput[]

export const inventoryService = {
  getAll: async (query: GetInventory) => {
    const where = buildInventoryWhere(query)

    const [data, total] = await Promise.all([
      findPage({
        query,
        columns: inventorySort,
        joins: Prisma.sql`
          JOIN product_sku ON product_sku.id = matched.id
          JOIN product ON product.id = product_sku.product_id
        `,
        findIds: () =>
          prisma.productSku.findMany({ where, select: { id: true }, orderBy: DEFAULT_ORDER }),
        findRows: (page) =>
          prisma.productSku.findMany({
            ...page,
            where: { AND: [where, page.where] },
            select: inventorySelect,
            orderBy: DEFAULT_ORDER,
          }),
      }),

      prisma.productSku.count({ where }),
    ])

    const reserved = await getReservedQuantities(data.map(({ id }) => id))

    return {
      data: data.map((row) => toInventoryItem(row, reserved)),
      meta: getPaginationMeta(query.page, query.limit, total),
    }
  },
  /** เฉพาะ SKU ที่เปิดขาย ไม่งั้นของที่เลิกขายแล้วจะค้างเป็นเรื่องต้องจัดการตลอด */
  getCounts: async () => {
    const [low, out] = await Promise.all([
      prisma.productSku.count({ where: { ...ON_SALE, ...stockWhere.LOW_STOCK } }),
      prisma.productSku.count({ where: { ...ON_SALE, ...stockWhere.OUT_OF_STOCK } }),
    ])
    return { low, out }
  },
  getMovements: async (role: UserRole, query: GetMovements) => {
    const where = buildMovementWhere(query)

    const [movements, total, filteredSku] = await Promise.all([
      findMovements(where, query),
      countMovements(where),
      query.skuId
        ? prisma.productSku.findUnique({ where: { id: query.skuId }, select: skuLabelSelect })
        : null,
    ])
    const users = await findUsers(movements.map((movement) => movement.createdById))

    return {
      data: movements.map(({ sku, createdById, ...movement }) => ({
        ...hideOrder(role, movement),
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
  getById: async (role: UserRole, id: string) => {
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
      ...toInventoryItem(data, await getReservedQuantities([id])),
      recentMovement: data.stockMovements.map((movement) => {
        const { order: _, ...fields } = hideOrder(role, movement)
        return fields
      }),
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
