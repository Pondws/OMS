import { Prisma, type Status } from "../../../generated/prisma/client"
import { imageUrl } from "../../lib/image-storage"
import { prisma } from "../../lib/prisma"
import type { GetSearchOptions } from "../../shared/schemas/get-search-options"
import { containsInsensitive } from "../../utils/contains-insensitive"
import { inventorySelect } from "../inventory/inventory.select"
import { getReservedQuantities } from "../inventory/reserved-stock"
import { variantLabel } from "../inventory/variant-label"
import { blockersOf, productSetSelect } from "../product-set/product-set.response"

type SaleState = { status: Status; deletedAt: Date | null }

/** เงื่อนไขเดียวกับ `sellableWhere` */
const isSellable = ({ product, ...sku }: SaleState & { product: SaleState }) =>
  [sku, product].every(({ status, deletedAt }) => status === "ACTIVE" && !deletedAt)

const sellableWhere = ({ search }: GetSearchOptions): Prisma.ProductSkuWhereInput => ({
  status: "ACTIVE",
  deletedAt: null,
  product: { status: "ACTIVE", deletedAt: null },
  ...(search && {
    OR: [{ sku: containsInsensitive(search) }, { product: { name: containsInsensitive(search) } }],
  }),
})

type SavedItem = {
  id: string
  skuId: string | null
  setId: string | null
  quantity: number
  components: { skuId: string; quantity: number }[]
}

/** จำนวนของแต่ละ SKU ใน 1 หน่วยของรายการ SKU เดียวกันอยู่ได้หลายกลุ่มในเซ็ต */
const unitQuantities = ({ skuId, components }: SavedItem) => {
  const quantities = new Map<string, number>(skuId ? [[skuId, 1]] : [])
  for (const component of components) {
    quantities.set(component.skuId, (quantities.get(component.skuId) ?? 0) + component.quantity)
  }
  return quantities
}

/** ข้อมูลที่ฟอร์มแก้ไขใช้กับสินค้าหรือเซ็ตที่อยู่ในออเดอร์แล้ว ใช้กับออเดอร์ที่ยังไม่ตัดสต็อกเท่านั้น */
export const getItemSales = async (items: SavedItem[]) => {
  const lines = items.map((item) => ({ ...item, perUnit: unitQuantities(item) }))
  const skuIds = [...new Set(lines.flatMap(({ perUnit }) => [...perUnit.keys()]))]
  const setIds = items.flatMap(({ setId }) => setId ?? [])
  const [skus, sets, reserved] = await Promise.all([
    prisma.productSku.findMany({
      where: { id: { in: skuIds } },
      select: {
        id: true,
        stock: true,
        status: true,
        deletedAt: true,
        product: { select: { status: true, deletedAt: true } },
      },
    }),
    setIds.length
      ? prisma.productSet.findMany({
          where: { id: { in: setIds }, status: "ACTIVE", deletedAt: null },
          select: productSetSelect,
        })
      : [],
    getReservedQuantities(skuIds),
  ])
  const ownQuantity = (skuId: string) =>
    lines.reduce((sum, { perUnit, quantity }) => sum + (perUnit.get(skuId) ?? 0) * quantity, 0)
  /** สต็อกหักยอดจองของออเดอร์อื่น */
  const availableOf = new Map(
    skus.map(({ id, stock }) => [id, stock - (reserved.get(id) ?? 0) + ownQuantity(id)]),
  )

  const saleOf = new Map(
    lines.flatMap(({ id, setId, quantity, perUnit }) => {
      const parts = skus.filter((sku) => perUnit.has(sku.id))
      if (!parts.length) return []
      const set = sets.find(({ id }) => id === setId)
      const isSetOpen = !setId || !!set
      const sale = {
        /** สต็อกหักยอดจองของออเดอร์อื่น เซ็ตคิดจากของที่เลือกซึ่งเหลือน้อยที่สุด */
        available: Math.min(
          ...parts.map((sku) => Math.floor(availableOf.get(sku.id)! / perUnit.get(sku.id)!)),
        ),
        /** เพิ่มจำนวนได้ไม่เกินนี้ null = ไม่จำกัด */
        maxQuantity: isSetOpen && parts.every(isSellable) ? null : quantity,
        /** เปลี่ยนของในเซ็ตได้ เงื่อนไขเดียวกับ `getSellableSet` */
        canChange: !!set && !blockersOf(set).length,
      }
      return [[id, sale] as const]
    }),
  )
  return { saleOf, availableOf }
}

export const getSellableSkus = async (query: GetSearchOptions) => {
  const skus = await prisma.productSku.findMany({
    where: sellableWhere(query),
    select: { ...inventorySelect, price: true },
    // sku ไม่ซ้ำกัน ลำดับจึงแน่นอน
    orderBy: [{ product: { name: "asc" } }, { sku: "asc" }],
    take: query.limit,
  })
  const reserved = await getReservedQuantities(skus.map(({ id }) => id))

  return skus.map((row) => {
    const cover = row.product.images[0]
    return {
      id: row.id,
      sku: row.sku,
      productName: row.product.name,
      variantLabel: variantLabel(row) || null,
      coverUrl: cover ? imageUrl(cover.path) : null,
      price: row.price.toFixed(2),
      stock: row.stock,
      reserved: reserved.get(row.id) ?? 0,
    }
  })
}
