import { Prisma } from "../../../generated/prisma/client"
import { thaiText } from "../../utils/sorting"

export const productCategorySort = {
  name: thaiText(Prisma.sql`category.name`),
  slug: thaiText(Prisma.sql`category.slug`),
  /** หมวดหลักไม่ได้อยู่ในหมวดไหน จึงอยู่ท้ายเสมอ */
  parent: thaiText(Prisma.sql`parent.name`),
  // รวมสินค้าของหมวดย่อยเหมือน toListItem ใน product-category.service.ts
  productCount: Prisma.sql`(
    SELECT COUNT(*) FROM product
    JOIN product_category AS own ON own.id = product.category_id
    WHERE product.deleted_at IS NULL AND (own.id = category.id OR own.parent_id = category.id)
  )`,
  status: Prisma.sql`category.status`,
  updatedAt: Prisma.sql`category.updated_at`,
}
