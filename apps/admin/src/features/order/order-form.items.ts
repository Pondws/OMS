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

export const addSku = (items: OrderFormItem[], sku: OrderType.SellableSku): OrderFormItem[] => {
  const added = toSkuItem(sku)
  if (!items.some((item) => isSku(item, sku.id))) return [...items, added]

  return items.map((item) => {
    if (!isSku(item, sku.id)) return item
    return {
      ...added,
      quantity: String(Math.min(parseQuantity(item.quantity) + 1, MAX_QUANTITY)),
      unitPrice: item.unitPrice,
      refusal:
        item.unitPrice === sku.price ? null : { reason: "PRICE_CHANGED", currentPrice: sku.price },
    }
  })
}

export const applyRefusals = (
  items: OrderFormItem[],
  refused: OrderType.RefusedItem[],
): OrderFormItem[] =>
  items.map((item) => {
    const found = refused.find(({ skuId }) => isSku(item, skuId))
    if (!found || item.type !== "SKU") return item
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
