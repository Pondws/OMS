import type { OrderFormItem, SkuItem } from "./order-form.values"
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

/** เลิกทำการลบ ถ้าเพิ่มสินค้าเดิมกลับมาเองแล้วไม่เพิ่มซ้ำ */
export const restoreItem = (items: OrderFormItem[], removed: OrderFormItem, index: number) =>
  items.some(({ key }) => key === removed.key) ? items : items.toSpliced(index, 0, removed)

export const applyRefusals = (
  items: OrderFormItem[],
  refused: OrderType.RefusedItem[],
): OrderFormItem[] =>
  items.map((item, position) => {
    // สินค้าเดียวกันมีได้หลายบรรทัด และอาจถูกปฏิเสธแค่บรรทัดเดียว
    const found = refused.find(({ index, skuId }) => index === position && isSku(item, skuId))
    if (!found || item.type !== "SKU") return item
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

/** จำนวนที่ขาดเมื่อเทียบกับสต็อกที่หักยอดจองแล้ว */
export const getShortage = (item: OrderFormItem) =>
  item.type === "SKU" ? Math.max(0, parseQuantity(item.quantity) - Math.max(0, item.available)) : 0
