import { Prisma } from "../../../generated/prisma/client"
import { thaiText } from "../../utils/sorting"
import { LOW_STOCK_THRESHOLD } from "./stock-status"

export const inventorySort = {
  product: thaiText(Prisma.sql`product.name`),
  sku: thaiText(Prisma.sql`product_sku.sku`),
  stock: Prisma.sql`product_sku.stock`,
  /** หมด ใกล้หมด มีสต็อก */
  stockStatus: Prisma.sql`CASE
    WHEN product_sku.stock = 0 THEN 0
    WHEN product_sku.stock <= ${LOW_STOCK_THRESHOLD} THEN 1
    ELSE 2
  END`,
  // กฎเดียวกับ saleStatusOf ใน inventory.service.ts
  status: Prisma.sql`CASE
    WHEN product.status = 'ACTIVE' THEN product_sku.status ELSE product.status
  END`,
}

export const movementSort = {
  createdAt: [Prisma.sql`movement.created_at`, Prisma.sql`movement.id`],
  product: thaiText(Prisma.sql`product.name`),
  sku: thaiText(Prisma.sql`product_sku.sku`),
  // กฎเดียวกับ isSkuDeleted ใน inventory.service.ts
  skuStatus: Prisma.sql`(COALESCE(product_sku.deleted_at, product.deleted_at) IS NOT NULL)`,
  reason: Prisma.sql`movement.reason`,
  delta: Prisma.sql`movement.delta`,
  stockAfter: Prisma.sql`movement.stock_after`,
  createdBy: thaiText(Prisma.sql`creator.name`),
}
