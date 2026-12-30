import { Prisma } from "../../../generated/prisma/client"
import { thaiText } from "../../utils/sorting"

export const productTagSort = {
  name: thaiText(Prisma.sql`product_tag.name`),
  // ตารางเชื่อมที่ Prisma สร้าง A = สินค้า B = แท็ก
  productCount: Prisma.sql`(
    SELECT COUNT(*) FROM "_product_to_product_tag" AS link
    JOIN product ON product.id = link."A"
    WHERE link."B" = product_tag.id AND product.deleted_at IS NULL
  )`,
  status: Prisma.sql`product_tag.status`,
  createdAt: Prisma.sql`product_tag.created_at`,
}
