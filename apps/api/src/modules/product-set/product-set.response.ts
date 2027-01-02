import { Prisma } from "../../../generated/prisma/client"
import { imageUrl } from "../../lib/image-storage"
import { inventorySelect } from "../inventory/inventory.select"
import { getReservedQuantities } from "../inventory/reserved-stock"
import { variantLabel } from "../inventory/variant-label"
import { canFill, highestTotal, maxSets, unavailableReason } from "./product-set.rules"

export const productSetSelect = {
  id: true,
  name: true,
  description: true,
  imagePath: true,
  price: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  groups: {
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      pickCount: true,
      maxPerOption: true,
      options: {
        orderBy: { sortOrder: "asc" },
        select: {
          skuId: true,
          extraPrice: true,
          defaultQuantity: true,
          sku: {
            select: {
              ...inventorySelect,
              price: true,
              deletedAt: true,
              product: { select: { ...inventorySelect.product.select, deletedAt: true } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.ProductSetSelect

export type ProductSetRow = Prisma.ProductSetGetPayload<{ select: typeof productSetSelect }>
type GroupRow = ProductSetRow["groups"][number]

/** กลุ่มที่เลือกไม่ครบ พร้อมของที่ปิดขายหรือลบแล้วในกลุ่มนั้น */
export const blockersOf = ({ groups }: Pick<ProductSetRow, "groups">) =>
  groups.flatMap((group) => {
    const unavailable = group.options.flatMap(({ skuId, sku }) => {
      const reason = unavailableReason(sku)
      if (!reason) return []
      return [
        { skuId, productName: sku.product.name, variantLabel: variantLabel(sku) || null, reason },
      ]
    })
    if (canFill(group, group.options.length - unavailable.length)) return []
    return [{ groupId: group.id, groupName: group.name, options: unavailable }]
  })

const sumOrNull = (values: (Prisma.Decimal | null)[]) =>
  values.reduce((sum, value) => (sum && value ? sum.plus(value) : null), new Prisma.Decimal(0))

/** คิดจากแบบที่ประหยัดน้อยที่สุดและแบบที่บวกมากที่สุด ไม่นับตัวเลือกที่ลบแล้ว */
const priceRange = ({ price, groups }: ProductSetRow) => {
  const totalOf = (valueOf: (option: GroupRow["options"][number]) => Prisma.Decimal) =>
    sumOrNull(
      groups.map((group) => {
        const options = group.options.filter(({ sku }) => unavailableReason(sku) !== "DELETED")
        return highestTotal(group, options.map(valueOf))
      }),
    )
  // ส่วนที่แพงกว่าซื้อแยกมากที่สุด คือแบบที่ประหยัดน้อยที่สุด
  const leastSaved = totalOf(({ extraPrice, sku }) => extraPrice.minus(sku.price))
  const mostAdded = totalOf(({ extraPrice }) => extraPrice)
  return {
    minSaving: leastSaved?.plus(price).negated().toFixed(2) ?? null,
    maxPrice: mostAdded?.plus(price).toFixed(2) ?? null,
  }
}

const toOption = (
  { skuId, sku, extraPrice, defaultQuantity }: GroupRow["options"][number],
  reserved: Map<string | null, number>,
) => {
  const cover = sku.product.images[0]
  return {
    skuId,
    sku: sku.sku,
    productName: sku.product.name,
    variantLabel: variantLabel(sku) || null,
    coverUrl: cover ? imageUrl(cover.path) : null,
    price: sku.price.toFixed(2),
    stock: sku.stock,
    reserved: reserved.get(skuId) ?? 0,
    extraPrice: extraPrice.toFixed(2),
    defaultQuantity,
    unavailableReason: unavailableReason(sku),
  }
}

const toResponse = (set: ProductSetRow, reserved: Map<string | null, number>) => {
  const { imagePath, price, groups, ...fields } = set
  const blockers = blockersOf(set)
  const options = groups.map((group) => group.options.map((option) => toOption(option, reserved)))

  return {
    ...fields,
    image: imagePath ? { path: imagePath, url: imageUrl(imagePath) } : null,
    price: price.toFixed(2),
    groups: groups.map((group, index) => ({ ...group, options: options[index] })),
    ...priceRange(set),
    isSellable: set.status === "ACTIVE" && !blockers.length,
    blockers,
    /** เป็นเพดาน เพราะขึ้นกับของที่เลือก และหลายกลุ่มหรือหลายเซ็ตอาจใช้ SKU เดียวกัน */
    available: Math.min(
      ...groups.map((group, index) =>
        maxSets(
          group,
          options[index]
            .filter((option) => !option.unavailableReason)
            .map(({ stock, reserved }) => Math.max(0, stock - reserved)),
        ),
      ),
    ),
  }
}

/** ใน transaction ต้องส่ง `client` ด้วย ไม่งั้นจะรอ connection ที่สองทั้งที่ยังถือ connection แรกอยู่ */
export const toProductSets = async (sets: ProductSetRow[], client?: Prisma.TransactionClient) => {
  const skuIds = sets.flatMap(({ groups }) =>
    groups.flatMap(({ options }) => options.map(({ skuId }) => skuId)),
  )
  const reserved = await getReservedQuantities([...new Set(skuIds)], client)
  return sets.map((set) => toResponse(set, reserved))
}
