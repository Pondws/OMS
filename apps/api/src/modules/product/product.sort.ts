import { Prisma } from "../../../generated/prisma/client"
import { thaiText } from "../../utils/sorting"

const ofSkus = (value: Prisma.Sql) => Prisma.sql`(
  SELECT ${value} FROM product_sku
  WHERE product_sku.product_id = product.id AND product_sku.deleted_at IS NULL
)`

const ACTIVE_ONLY = Prisma.sql`FILTER (WHERE product_sku.status = 'ACTIVE')`

/** ราคาและสต็อกเลือก SKU แบบเดียวกับ toProductListItem ใน product.list.ts แก้แล้วต้องแก้ทั้งสองที่ */
export const productSort = {
  name: thaiText(Prisma.sql`product.name`),
  category: thaiText(Prisma.sql`product_category.name`),
  skuCount: ofSkus(Prisma.sql`COUNT(*)`),
  minPrice: ofSkus(
    Prisma.sql`COALESCE(MIN(product_sku.price) ${ACTIVE_ONLY}, MIN(product_sku.price))`,
  ),
  totalStock: ofSkus(
    Prisma.sql`COALESCE(SUM(product_sku.stock) ${ACTIVE_ONLY}, SUM(product_sku.stock), 0)`,
  ),
  status: Prisma.sql`product.status`,
  updatedAt: Prisma.sql`product.updated_at`,
}
