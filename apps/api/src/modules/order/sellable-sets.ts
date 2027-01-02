import type { Prisma } from "../../../generated/prisma/client"
import { prisma } from "../../lib/prisma"
import type { GetSearchOptions } from "../../shared/schemas/get-search-options"
import { containsInsensitive } from "../../utils/contains-insensitive"
import {
  blockersOf,
  productSetSelect,
  toProductSets,
  type ProductSetRow,
} from "../product-set/product-set.response"
import { isFixed } from "../product-set/product-set.rules"

/** สิ่งที่ฟอร์มออเดอร์ใช้เลือกของและแสดงราคา */
export const toSellableSets = async (sets: ProductSetRow[], client?: Prisma.TransactionClient) =>
  (await toProductSets(sets, client)).map(
    ({ id, name, image, price, updatedAt, available, groups }) => ({
      id,
      name,
      coverUrl: image?.url ?? null,
      price,
      updatedAt,
      available,
      groups: groups.map((group) => ({
        id: group.id,
        name: group.name,
        pickCount: group.pickCount,
        maxPerOption: group.maxPerOption,
        isFixed: isFixed(group),
        options: group.options
          .filter(({ unavailableReason }) => unavailableReason !== "DELETED")
          .map((option) => ({
            skuId: option.skuId,
            productName: option.productName,
            variantLabel: option.variantLabel,
            coverUrl: option.coverUrl,
            extraPrice: option.extraPrice,
            defaultQuantity: option.defaultQuantity,
            stock: option.stock,
            reserved: option.reserved,
            isSellable: !option.unavailableReason,
          })),
      })),
    }),
  )

export const getSellableSets = async ({ search, limit }: GetSearchOptions) => {
  const sets = await prisma.productSet.findMany({
    where: {
      status: "ACTIVE",
      deletedAt: null,
      ...(search && { name: containsInsensitive(search) }),
    },
    select: productSetSelect,
    orderBy: [{ name: "asc" }, { id: "asc" }],
  })
  // ต้องตัดเซ็ตที่เลือกไม่ครบออกก่อนจำกัดจำนวน ไม่งั้นเซ็ตที่ขายได้อาจตกไปอยู่นอกรายการ
  return toSellableSets(sets.filter((set) => !blockersOf(set).length).slice(0, limit))
}
