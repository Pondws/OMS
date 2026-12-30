import { Prisma } from "../../../generated/prisma/client"
import { thaiText } from "../../utils/sorting"

export const variantAttributeSort = {
  name: thaiText(Prisma.sql`variant_attribute.name`),
  code: thaiText(Prisma.sql`variant_attribute.code`),
  type: Prisma.sql`variant_attribute.type`,
  optionCount: Prisma.sql`(
    SELECT COUNT(*) FROM variant_option WHERE variant_option.attribute_id = variant_attribute.id
  )`,
  productCount: Prisma.sql`(
    SELECT COUNT(*) FROM product_attribute
    JOIN product ON product.id = product_attribute.product_id
    WHERE product_attribute.attribute_id = variant_attribute.id AND product.deleted_at IS NULL
  )`,
  status: Prisma.sql`variant_attribute.status`,
  updatedAt: Prisma.sql`variant_attribute.updated_at`,
}
