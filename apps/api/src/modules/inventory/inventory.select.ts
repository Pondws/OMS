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
  stockMovements: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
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

export const inventoryDetailSelect = {
  ...inventorySelect,
  stockMovements: {
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 3,
    select: movementSelect,
  },
  _count: { select: { stockMovements: true } },
} satisfies Prisma.ProductSkuSelect

export type InventoryRow = Prisma.ProductSkuGetPayload<{ select: typeof inventorySelect }>
export type InventoryDetailRow = Prisma.ProductSkuGetPayload<{
  select: typeof inventoryDetailSelect
}>
