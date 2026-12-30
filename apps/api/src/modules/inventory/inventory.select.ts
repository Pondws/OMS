import { Prisma } from "../../../generated/prisma/client"

export const inventorySelect = {
  id: true,
  sku: true,
  stock: true,
  status: true,
  product: {
    select: {
      id: true,
      name: true,
      status: true,
      images: {
        where: { groupId: null },
        orderBy: { sortOrder: "asc" },
        take: 1,
        select: { path: true },
      },
      attributes: { select: { attributeId: true, sortOrder: true } },
    },
  },
  values: { select: { option: { select: { name: true, attributeId: true } } } },
} satisfies Prisma.ProductSkuSelect

export const movementSelect = {
  id: true,
  delta: true,
  stockAfter: true,
  reason: true,
  note: true,
  createdById: true,
  createdAt: true,
} satisfies Prisma.StockMovementSelect

/** ข้อมูลที่ใช้บอกว่าเป็น SKU ไหน รวม SKU ที่ลบแล้ว */
export const skuLabelSelect = {
  id: true,
  sku: true,
  deletedAt: true,
  product: {
    select: {
      id: true,
      name: true,
      deletedAt: true,
      attributes: inventorySelect.product.select.attributes,
    },
  },
  values: inventorySelect.values,
} satisfies Prisma.ProductSkuSelect

const orderMovementSelect = {
  ...movementSelect,
  order: { select: { id: true, number: true } },
} satisfies Prisma.StockMovementSelect

export const movementListSelect = {
  ...orderMovementSelect,
  sku: { select: skuLabelSelect },
} satisfies Prisma.StockMovementSelect

export const inventoryDetailSelect = {
  ...inventorySelect,
  stockMovements: {
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 3,
    select: orderMovementSelect,
  },
  _count: { select: { stockMovements: true } },
} satisfies Prisma.ProductSkuSelect

export type SkuLabelRow = Prisma.ProductSkuGetPayload<{ select: typeof skuLabelSelect }>
export type InventoryRow = Prisma.ProductSkuGetPayload<{ select: typeof inventorySelect }>
