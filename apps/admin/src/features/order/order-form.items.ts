import { isSameSet, refuseSet } from "./order-form.sets"
import type { OrderFormItem, SavedSetItem, SetItem, SkuItem } from "./order-form.values"
import { MAX_QUANTITY } from "./order.const"
import type { OrderType } from "./order.types"

const isSku = (item: OrderFormItem, skuId: string): item is SkuItem =>
  item.type === "SKU" && item.skuId === skuId

/** จำนวนที่กรอก ยังไม่ถูกต้องได้ 0 */
export const parseQuantity = (text: string) => (/^\d{1,5}$/.test(text) ? Number(text) : 0)

const toSkuItem = (sku: OrderType.SellableSku): SkuItem => ({
  type: "SKU",
  key: sku.id,
  skuId: sku.id,
  sku: sku.sku,
  name: sku.productName,
  variantLabel: sku.variantLabel,
  coverUrl: sku.coverUrl,
  unitPrice: sku.price,
  quantity: "1",
  available: sku.stock - sku.reserved,
  refusal: null,
})

export const addSku = (
  items: OrderFormItem[],
  sku: OrderType.SellableSku,
  /** สินค้าที่อยู่ในออเดอร์ตอนเปิดฟอร์ม */
  savedItems: SkuItem[] = [],
): OrderFormItem[] => {
  const added = toSkuItem(sku)
  const found = items.findIndex((item) => isSku(item, sku.id))
  if (found === -1) {
    const removed = savedItems.find(({ skuId }) => skuId === sku.id)
    if (!removed?.saved) return [...items, added]
    // ค้นเจอแปลว่าขายอยู่ แม้ตอนเปิดฟอร์มจะปิดขาย
    const saved = { ...removed.saved, maxQuantity: null }
    return [...items, { ...removed, quantity: "1", saved }]
  }

  return items.map((item, index) => {
    if (index !== found || !isSku(item, sku.id)) return item
    const quantity = String(Math.min(parseQuantity(item.quantity) + 1, MAX_QUANTITY))
    // ยอดจองที่ค้นได้รวมของออเดอร์นี้เองด้วย จึงใช้ยอดที่ได้มากับออเดอร์
    if (item.saved) return { ...item, quantity, saved: { ...item.saved, maxQuantity: null } }
    return {
      ...added,
      quantity,
      unitPrice: item.unitPrice,
      refusal:
        item.unitPrice === sku.price ? null : { reason: "PRICE_CHANGED", currentPrice: sku.price },
    }
  })
}

/**
 * เพิ่มเซ็ต หรือแทนที่รายการ `item.key` เมื่อแก้ของที่เลือก
 * เลือกเหมือนกับอีกรายการทุกชิ้นจะรวมเป็นรายการเดียว
 */
export const saveSet = (items: OrderFormItem[], item: SetItem | SavedSetItem): OrderFormItem[] => {
  const isEditing = items.some(({ key }) => key === item.key)
  const same = items.find((other) => other.key !== item.key && isSameSet(other, item))
  if (!same) {
    return isEditing
      ? items.map((other) => (other.key === item.key ? item : other))
      : [...items, item]
  }

  const quantity = parseQuantity(same.quantity) + parseQuantity(item.quantity)
  return items.flatMap((other) => {
    if (other.key === item.key) return []
    if (other !== same) return [other]
    return [{ ...item, key: same.key, quantity: String(Math.min(quantity, MAX_QUANTITY)) }]
  })
}

/** เลิกเปลี่ยนของ กลับไปใช้ของและราคาเดิม ส่วนจำนวนเป็นที่แก้ล่าสุด */
export const restoreSavedSet = (items: OrderFormItem[], key: string): OrderFormItem[] =>
  items.map((item) =>
    item.key === key && item.type === "SET" && item.saved
      ? { ...item.saved, quantity: item.quantity }
      : item,
  )

/** เลิกทำการลบ ถ้าเพิ่มสินค้าเดิมกลับมาเองแล้วไม่เพิ่มซ้ำ */
export const restoreItem = (items: OrderFormItem[], removed: OrderFormItem, index: number) =>
  items.some((item) => item.key === removed.key || isSameSet(item, removed))
    ? items
    : items.toSpliced(index, 0, removed)

export const applyRefusals = (
  items: OrderFormItem[],
  refused: OrderType.RefusedItem[],
): OrderFormItem[] =>
  items.map((item, position) => {
    // สินค้าเดียวกันมีได้หลายบรรทัด และอาจถูกปฏิเสธแค่บรรทัดเดียว
    const found = refused.find(({ index }) => index === position)
    if (!found) return item
    if ("setId" in found) {
      if (item.type === "SET" && item.setId === found.setId) return refuseSet(item, found)
      if (item.type === "SAVED_SET" && item.setId === found.setId) {
        return { ...item, saved: { ...item.saved, maxQuantity: item.saved.quantity } }
      }
      return item
    }
    if (!isSku(item, found.skuId)) return item
    if (item.saved) {
      return { ...item, saved: { ...item.saved, maxQuantity: item.saved.quantity } }
    }
    return { ...item, refusal: { reason: found.reason, currentPrice: found.currentPrice } }
  })

export const canAcceptPrice = (refusal: NonNullable<SkuItem["refusal"]>) =>
  refusal.reason === "PRICE_CHANGED" && refusal.currentPrice !== null

export const acceptPrice = (items: OrderFormItem[], skuId: string): OrderFormItem[] =>
  items.map((item) => {
    if (!isSku(item, skuId) || !item.refusal || !canAcceptPrice(item.refusal)) return item
    return { ...item, unitPrice: item.refusal.currentPrice ?? item.unitPrice, refusal: null }
  })

type SkuUse = Pick<SkuItem, "skuId" | "name" | "variantLabel" | "available"> & { quantity: number }

/** SKU ที่รายการนี้ใช้ทั้งหมด SKU เดียวกันอยู่ได้หลายกลุ่มในเซ็ต */
export const getSkuUses = (item: OrderFormItem): SkuUse[] => {
  const quantity = parseQuantity(item.quantity)
  if (item.type === "CUSTOM") return []
  if (item.type === "SKU") return [{ ...item, quantity }]
  return item.components.map((component) => ({
    ...component,
    quantity: component.quantity * quantity,
  }))
}

export type Shortage = {
  name: string
  variantLabel: string | null
  /** ที่ต้องใช้ทั้งออเดอร์ */
  needed: number
  /** สต็อกหักยอดจองของออเดอร์อื่น */
  available: number
  missing: number
  /** มีรายการอื่นในออเดอร์ใช้ SKU นี้ด้วย */
  isShared: boolean
}

/**
 * SKU ที่ไม่พอเมื่อรวมทุกรายการในออเดอร์ คิดทีละรายการจะดูเหมือนพอทั้งที่แย่งของกัน
 * `savedAvailable` ของออเดอร์ที่กำลังแก้ต้องมาก่อนยอดที่ค้นได้ ซึ่งนับที่ออเดอร์นี้จองไว้เองด้วย
 */
export const getShortages = (
  items: OrderFormItem[],
  savedAvailable: Record<string, number> = {},
) => {
  const totals = new Map<string, Omit<Shortage, "missing" | "isShared"> & { users: Set<string> }>()
  for (const item of items) {
    for (const { skuId, name, variantLabel, quantity, available } of getSkuUses(item)) {
      const total = totals.get(skuId)
      totals.set(skuId, {
        name,
        variantLabel,
        needed: (total?.needed ?? 0) + quantity,
        available: savedAvailable[skuId] ?? Math.min(total?.available ?? available, available),
        users: (total?.users ?? new Set<string>()).add(item.key),
      })
    }
  }

  const shortages = new Map<string, Shortage>()
  for (const [skuId, { users, ...total }] of totals) {
    const missing = total.needed - Math.max(0, total.available)
    if (missing > 0) shortages.set(skuId, { ...total, missing, isShared: users.size > 1 })
  }
  return shortages
}
