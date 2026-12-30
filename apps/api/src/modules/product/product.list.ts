import { Prisma } from "../../../generated/prisma/client"
import { imageUrl } from "../../lib/image-storage"
import { containsInsensitive } from "../../utils/contains-insensitive"
import type { GetProducts } from "./product.schema"

export const productListSelect = {
  id: true,
  name: true,
  status: true,
  updatedAt: true,
  category: { select: { id: true, name: true } },
  skus: {
    where: { deletedAt: null },
    select: { price: true, stock: true, status: true },
  },
  images: {
    where: { groupId: null },
    orderBy: { sortOrder: "asc" },
    take: 1,
    select: { path: true },
  },
} satisfies Prisma.ProductSelect

type ProductRow = Prisma.ProductGetPayload<{ select: typeof productListSelect }>

export const buildProductWhere = ({ search, categoryId, status }: GetProducts) =>
  ({
    deletedAt: null,
    ...(status && { status }),
    ...(categoryId && { category: { OR: [{ id: categoryId }, { parentId: categoryId }] } }),
    ...(search && {
      OR: [
        { name: containsInsensitive(search) },
        { skus: { some: { deletedAt: null, sku: containsInsensitive(search) } } },
      ],
    }),
  }) satisfies Prisma.ProductWhereInput

/** product.sort.ts เรียงราคาและสต็อกด้วยกฎเดียวกันใน SQL แก้แล้วต้องแก้ทั้งสองที่ */
export const toProductListItem = ({ skus, images, ...product }: ProductRow) => {
  const active = skus.filter((s) => s.status === "ACTIVE")
  const counted = active.length ? active : skus
  const prices = counted.map((s) => s.price)

  return {
    ...product,
    coverUrl: images[0] ? imageUrl(images[0].path) : null,
    skuCount: skus.length,
    minPrice: prices.length ? Prisma.Decimal.min(...prices).toFixed(2) : null,
    maxPrice: prices.length ? Prisma.Decimal.max(...prices).toFixed(2) : null,
    totalStock: counted.reduce((sum, s) => sum + s.stock, 0),
    /** รวม SKU ที่ปิดขาย ใช้เตือนก่อนลบ */
    remainingStock: skus.reduce((sum, s) => sum + s.stock, 0),
  }
}
