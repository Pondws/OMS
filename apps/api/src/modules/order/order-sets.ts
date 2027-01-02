import type { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import {
  blockersOf,
  productSetSelect,
  type ProductSetRow,
} from "../product-set/product-set.response"
import { isFixed } from "../product-set/product-set.rules"
import type { SetItemInput } from "./order.schema"
import { toSellableSets } from "./sellable-sets"

type Tx = Prisma.TransactionClient
type SetRow = ProductSetRow & { deletedAt: Date | null }
type Group = SetRow["groups"][number]

/** ของที่ได้จริงใน 1 เซ็ต */
export type SetPick = {
  skuId: string
  /** null = ของตายตัว */
  groupName: string | null
  extraPrice: Prisma.Decimal
  /** ต่อ 1 เซ็ต */
  quantity: number
}

/**
 * ต้องล็อกก่อน SKU ลำดับเดียวกับการแก้เซ็ต
 * ใช้ FOR SHARE เพื่อไม่ให้เซ็ตถูกแก้ระหว่างอ่านราคากับบันทึก แต่ขายเซ็ตเดียวกันพร้อมกันได้
 */
export const lockSets = async (tx: Tx, ids: string[]) => {
  if (!ids.length) return new Map<string, SetRow>()
  await tx.$queryRaw`
    SELECT id FROM product_set WHERE id = ANY(${ids}::uuid[]) ORDER BY id FOR SHARE
  `
  const sets = await tx.productSet.findMany({
    where: { id: { in: ids } },
    select: { ...productSetSelect, deletedAt: true },
  })
  return new Map(sets.map((set) => [set.id, set]))
}

export const isSetOpen = (set: SetRow | undefined): set is SetRow =>
  set?.status === "ACTIVE" && !set.deletedAt

/** เซ็ตล่าสุดที่หน้าเว็บใช้แทนได้ null = ขายไม่ได้แล้ว */
export const currentSetOf = async (tx: Tx, set: SetRow | undefined) =>
  isSetOpen(set) && !blockersOf(set).length ? (await toSellableSets([set], tx))[0] : null

const checkChoice = (
  { name, pickCount, maxPerOption, options }: Group,
  picked: SetItemInput["choices"][number]["options"],
  refuse: (message: string) => AppError,
) => {
  const quantities = new Map(picked.map(({ skuId, quantity }) => [skuId, quantity]))
  if (quantities.size !== picked.length) throw refuse(`"${name}" มีตัวเลือกซ้ำกัน`)
  if (picked.some(({ skuId }) => !options.some((option) => option.skuId === skuId))) {
    throw refuse(`"${name}" มีสินค้าที่ไม่ได้อยู่ในกลุ่ม`)
  }
  const total = picked.reduce((sum, { quantity }) => sum + quantity, 0)
  if (total !== pickCount) throw refuse(`"${name}" ต้องเลือก ${pickCount} ชิ้น แต่เลือกมา ${total} ชิ้น`)
  if (maxPerOption !== null && picked.some(({ quantity }) => quantity > maxPerOption)) {
    throw refuse(`"${name}" เลือกแบบเดิมได้ไม่เกิน ${maxPerOption} ชิ้น`)
  }
  return quantities
}

/** ตรวจของที่เลือกกับเซ็ตเวอร์ชันเดียวกับที่หน้าเว็บเห็น แล้วเติมของตายตัวให้ */
export const pickOptions = (
  { groups }: SetRow,
  choices: SetItemInput["choices"],
  index: number,
): SetPick[] => {
  const refuse = (message: string) => new AppError(400, message, `items.${index}.choices`)
  const chosen = new Map(choices.map(({ groupId, options }) => [groupId, options]))
  if (chosen.size !== choices.length) throw refuse("ส่งกลุ่มเดียวกันซ้ำไม่ได้")
  const choosable = new Set(groups.filter((group) => !isFixed(group)).map(({ id }) => id))
  if (choices.some(({ groupId }) => !choosable.has(groupId))) {
    throw refuse("มีกลุ่มที่เลือกไม่ได้ในเซ็ตนี้")
  }

  return groups.flatMap((group) => {
    if (isFixed(group)) {
      const [{ skuId, extraPrice }] = group.options
      return [{ skuId, extraPrice, groupName: null, quantity: group.pickCount }]
    }
    const quantities = checkChoice(group, chosen.get(group.id) ?? [], refuse)
    // เรียงตามเซ็ต ไม่ใช่ตามที่ส่งมา
    return group.options.flatMap(({ skuId, extraPrice }) => {
      const quantity = quantities.get(skuId)
      return quantity ? [{ skuId, extraPrice, groupName: group.name, quantity }] : []
    })
  })
}

export const setPriceOf = (price: Prisma.Decimal, picks: SetPick[]) =>
  picks.reduce((sum, { extraPrice, quantity }) => sum.plus(extraPrice.times(quantity)), price)
