import isEqual from "lodash/isEqual"

import { formatBaht } from "@/lib/format-money"
import { satangToText, toSatang } from "@/lib/satang"

import type { OrderFormItem, SavedSetItem, SetComponent, SetItem } from "./order-form.values"
import type { OrderType } from "./order.types"

/** id ของกลุ่ม → SKU → จำนวนที่เลือก ไม่มีของตายตัว เพราะ API เติมเอง */
export type SetPicks = Record<string, Record<string, number>>

type PickRule = Pick<OrderType.SetGroup, "pickCount" | "maxPerOption">

const getLimit = ({ pickCount, maxPerOption }: PickRule) => maxPerOption ?? pickCount

const sum = (quantities: number[]) => quantities.reduce((total, quantity) => total + quantity, 0)

const getPicked = ({ id }: Pick<OrderType.SetGroup, "id">, picks: SetPicks) => picks[id] ?? {}

export const getPickedCount = (group: Pick<OrderType.SetGroup, "id">, picks: SetPicks) =>
  sum(Object.values(getPicked(group, picks)))

/** ดูจาก API ไม่นับตัวเลือกเอง เพราะตัวที่ลบแล้วไม่ถูกส่งมา */
export const isFixedSet = ({ groups }: OrderType.SellableSet) =>
  groups.every(({ isFixed }) => isFixed)

/** กฎเดียวกับ `canFill` ของ API */
export const canSell = ({ groups }: Pick<OrderType.SellableSet, "groups">) =>
  groups.every((group) => {
    const count = group.options.filter(({ isSellable }) => isSellable).length
    return count * getLimit(group) >= group.pickCount
  })

const buildPicks = (
  { groups }: OrderType.SellableSet,
  getQuantity: (option: OrderType.SetOption, group: OrderType.SetGroup) => number,
): SetPicks =>
  Object.fromEntries(
    groups.flatMap((group) => {
      if (group.isFixed) return []
      const entries = group.options.flatMap((option) => {
        // ตัวที่ปิดขายเว้นไว้ พนักงานจะได้ถามลูกค้าว่าเปลี่ยนเป็นอะไร ส่วนของหมดยังรับออเดอร์ได้
        const quantity = option.isSellable ? getQuantity(option, group) : 0
        return quantity > 0 ? [[option.skuId, quantity] as const] : []
      })
      return [[group.id, Object.fromEntries(entries)] as const]
    }),
  )

export const getDefaultPicks = (set: OrderType.SellableSet) =>
  buildPicks(set, ({ defaultQuantity }) => defaultQuantity)

/** ของที่เลือกไว้เท่าที่ยังใช้ได้ในเซ็ตล่าสุด จับคู่ด้วยชื่อกลุ่ม เพราะการแก้เซ็ตสร้างกลุ่มใหม่ทั้งหมด */
export const getCarriedPicks = (set: OrderType.SellableSet, components: SetComponent[]) =>
  buildPicks(set, ({ skuId }, group) => {
    const chosen = components.filter(({ groupName }) => groupName === group.name)
    // เลือกได้ชิ้นเดียวแต่เดิมมีหลายชิ้น ไม่รู้ว่าลูกค้าอยากเก็บชิ้นไหน
    if (group.pickCount === 1 && sum(chosen.map(({ quantity }) => quantity)) > 1) return 0
    const quantity = chosen.find((component) => component.skuId === skuId)?.quantity ?? 0
    return Math.min(quantity, getLimit(group))
  })

/** สิ่งที่ยังต้องแก้ในกลุ่ม null = ครบแล้ว */
export const getGroupIssue = (group: OrderType.SetGroup, picks: SetPicks) => {
  if (group.isFixed) return null
  const { name, pickCount, maxPerOption } = group
  const missing = pickCount - getPickedCount(group, picks)
  if (missing > 0) return `${name} เหลืออีก ${missing.toLocaleString()} ชิ้น`
  if (missing < 0) return `${name} เกินมา ${(-missing).toLocaleString()} ชิ้น`
  const isRepeated = Object.values(getPicked(group, picks)).some(
    (quantity) => quantity > getLimit(group),
  )
  return isRepeated ? `${name} เลือกแบบเดิมได้ไม่เกิน ${maxPerOption?.toLocaleString()} ชิ้น` : null
}

/** จำนวนสูงสุดที่ตัวเลือกนี้เพิ่มไปถึงได้ โดยไม่เกินที่กลุ่มต้องเลือก */
export const getMaxPick = (group: OrderType.SetGroup, picks: SetPicks, skuId: string) => {
  const current = getPicked(group, picks)[skuId] ?? 0
  const left = Math.max(0, group.pickCount - getPickedCount(group, picks))
  return Math.min(getLimit(group), current + left)
}

const getComponents = ({ groups }: OrderType.SellableSet, picks: SetPicks): SetComponent[] =>
  groups.flatMap((group) =>
    group.options.flatMap((option) => {
      const quantity = group.isFixed
        ? group.pickCount
        : (getPicked(group, picks)[option.skuId] ?? 0)
      if (quantity < 1) return []
      return [
        {
          skuId: option.skuId,
          groupName: group.isFixed ? null : group.name,
          name: option.productName,
          variantLabel: option.variantLabel,
          quantity,
          extraPrice: option.extraPrice,
          available: option.stock - option.reserved,
        },
      ]
    }),
  )

/** สูตรเดียวกับ `setPriceOf` ของ API ซึ่งคิดใหม่ตอนบันทึกเสมอ */
export const getSetPrice = (set: OrderType.SellableSet, picks: SetPicks) =>
  satangToText(
    getComponents(set, picks).reduce(
      (total, { extraPrice, quantity }) => total + toSatang(extraPrice) * BigInt(quantity),
      toSatang(set.price),
    ),
  )

/** เรียงตามเซ็ต ไม่ใช่ตามที่กด เพื่อให้เทียบได้ว่าเลือกเหมือนกัน */
const toChoices = ({ groups }: OrderType.SellableSet, picks: SetPicks): OrderType.SetChoice[] =>
  groups
    .filter(({ isFixed }) => !isFixed)
    .map((group) => ({
      groupId: group.id,
      options: group.options.flatMap(({ skuId }) => {
        const quantity = getPicked(group, picks)[skuId] ?? 0
        return quantity > 0 ? [{ skuId, quantity }] : []
      }),
    }))

export const toSetItem = (set: OrderType.SellableSet, picks: SetPicks): SetItem => ({
  type: "SET",
  key: crypto.randomUUID(),
  setId: set.id,
  name: set.name,
  unitPrice: getSetPrice(set, picks),
  quantity: "1",
  components: getComponents(set, picks),
  set,
  choices: toChoices(set, picks),
  refusal: null,
})

/** จำนวนของแต่ละ SKU ไม่ว่ามาจากกลุ่มไหน กฎเดียวกับ `componentChanges` ของ API */
const countSkus = (components: SetComponent[]) =>
  components.reduce<Record<string, number>>(
    (counts, { skuId, quantity }) => ({ ...counts, [skuId]: (counts[skuId] ?? 0) + quantity }),
    {},
  )

const getSavedSet = (item?: SetItem | SavedSetItem) =>
  item?.type === "SAVED_SET" ? item : item?.saved

const hasSavedContents = (saved: SavedSetItem | undefined, components: SetComponent[]) =>
  !!saved && isEqual(countSkus(saved.components), countSkus(components))

/**
 * รายการที่ได้เมื่อยืนยันของที่เลือก `item` คือรายการที่กำลังแก้
 * เซ็ตที่บันทึกแล้วและเลือกเหมือนเดิมได้รายการเดิม ราคาที่ตกลงไว้จึงไม่เปลี่ยนตามเซ็ตล่าสุด
 */
export const chooseSet = (
  set: OrderType.SellableSet,
  picks: SetPicks,
  item?: SetItem | SavedSetItem,
): SetItem | SavedSetItem => {
  const chosen = toSetItem(set, picks)
  if (!item) return chosen
  const { key, quantity } = item
  const saved = getSavedSet(item)
  if (!saved) return { ...chosen, key, quantity }
  return hasSavedContents(saved, chosen.components)
    ? { ...saved, quantity }
    : { ...chosen, key, quantity, saved }
}

/** ราคาต่อเซ็ตที่จะได้เมื่อยืนยัน เทียบกับที่บอกลูกค้าไว้ (`null` = ยังไม่เคยบอกราคาอื่น) */
export const getChoicePrice = (
  set: OrderType.SellableSet,
  picks: SetPicks,
  item?: SetItem | SavedSetItem,
) => {
  const saved = getSavedSet(item)
  const isRefused = item?.type === "SET" && item.refusal !== null
  const isComplete = set.groups.every((group) => getGroupIssue(group, picks) === null)
  const isSame = isComplete && hasSavedContents(saved, getComponents(set, picks))
  return {
    price: saved && isSame ? saved.unitPrice : getSetPrice(set, picks),
    previousPrice: saved?.unitPrice ?? (isRefused ? item.unitPrice : null),
    /** ของเหมือนที่บันทึกไว้ทุกชิ้น */
    isSame,
  }
}

export const getPriceChangeText = (previousPrice: string | null, price: string) =>
  previousPrice === null || previousPrice === price
    ? null
    : `ราคาเดิม ${formatBaht(previousPrice)} ราคาใหม่ ${formatBaht(price)}`

/** เซ็ตเวอร์ชันเดียวกันที่เลือกเหมือนกันทุกชิ้น ไม่นับเซ็ตที่บันทึกแล้ว เพราะแต่ละรายการมี id ในออเดอร์ */
export const isSameSet = (a: OrderFormItem, b: OrderFormItem) =>
  a.type === "SET" &&
  b.type === "SET" &&
  !a.saved &&
  !b.saved &&
  a.setId === b.setId &&
  a.set.updatedAt === b.set.updatedAt &&
  isEqual(a.choices, b.choices)

const closeOptions = (set: OrderType.SellableSet, skuIds: string[]): OrderType.SellableSet => ({
  ...set,
  groups: set.groups.map((group) => ({
    ...group,
    options: group.options.map((option) =>
      skuIds.includes(option.skuId) ? { ...option, isSellable: false } : option,
    ),
  })),
})

export const refuseSet = (item: SetItem, refused: OrderType.RefusedSet): SetItem =>
  refused.reason === "SET_CHANGED"
    ? { ...item, refusal: { reason: refused.reason, currentSet: refused.currentSet } }
    : {
        ...item,
        set: closeOptions(item.set, refused.skuIds),
        refusal: { reason: refused.reason, skuIds: refused.skuIds },
      }

/** เซ็ตที่เปิดแผงเลือกใหม่ได้ null = ขายไม่ได้แล้ว */
export const getUsableSet = ({ set, refusal }: SetItem) => {
  const usable = refusal?.reason === "SET_CHANGED" ? refusal.currentSet : set
  return usable && canSell(usable) ? usable : null
}
