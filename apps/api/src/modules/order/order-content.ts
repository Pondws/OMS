import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { MAX_AMOUNT } from "../../shared/schemas/money"
import { skuLabelSelect } from "../inventory/inventory.select"
import { variantLabel } from "../inventory/variant-label"
import { currentSetOf, isSetOpen, lockSets, pickOptions, setPriceOf } from "./order-sets"
import { orderTotals } from "./order.money"
import type { CreateOrder, OrderItemInput, SetItemInput, UpdateOrder } from "./order.schema"

const skuSelect = {
  ...skuLabelSelect,
  price: true,
  status: true,
  product: { select: { ...skuLabelSelect.product.select, status: true } },
} satisfies Prisma.ProductSkuSelect

type SkuRow = Prisma.ProductSkuGetPayload<{ select: typeof skuSelect }>
type RefusalReason = "NOT_FOUND" | "DELETED" | "INACTIVE" | "PRICE_CHANGED"

export const lockSkus = async (tx: Prisma.TransactionClient, ids: string[]) => {
  if (!ids.length) return new Map<string, SkuRow>()
  // การบันทึกรายการล็อก SKU ผ่าน foreign key อยู่แล้ว ล็อกเองก่อนเพื่อให้เรียงแบบเดียวกับการตัดสต็อก
  // ไม่งั้นการสร้างออเดอร์กับการตัดสต็อกหรือแก้สินค้าอาจรอกันเป็นวง
  await tx.$queryRaw`
    SELECT id FROM product_sku WHERE id = ANY(${ids}::uuid[])
    ORDER BY product_id, id FOR KEY SHARE
  `
  const skus = await tx.productSku.findMany({ where: { id: { in: ids } }, select: skuSelect })
  return new Map(skus.map((sku) => [sku.id, sku]))
}

const refusalOf = (
  sku: SkuRow | undefined,
  shownPrice: string | null,
): RefusalReason | undefined => {
  if (!sku) return "NOT_FOUND"
  if (sku.deletedAt ?? sku.product.deletedAt) return "DELETED"
  if (sku.status !== "ACTIVE" || sku.product.status !== "ACTIVE") return "INACTIVE"
  if (shownPrice !== null && !sku.price.equals(shownPrice)) return "PRICE_CHANGED"
}

export type WantedSku = {
  /** ตำแหน่งในรายการที่ส่งมา */
  index: number
  skuId: string
  /** ราคาที่หน้าเว็บแสดง null = รายการเดิมที่เพิ่มจำนวน ซึ่งใช้ราคาเดิมเสมอ */
  shownPrice: string | null
}

export type WantedSet = {
  index: number
  setId: string
  /** null = เซ็ตเดิมที่เพิ่มจำนวน ซึ่งใช้ของและราคาเดิมเสมอ */
  sale: SetItemInput | null
  /** ของที่เลือกไว้แล้วในเซ็ตเดิม */
  savedSkuIds: string[]
}

export type Wanted = { skus: WantedSku[]; sets: WantedSet[] }

const refuseSkus = (wanted: WantedSku[], skus: Map<string, SkuRow>) =>
  wanted.flatMap(({ index, skuId, shownPrice }) => {
    const sku = skus.get(skuId)
    const reason = refusalOf(sku, shownPrice)
    if (!reason) return []
    const currentPrice = reason === "DELETED" ? null : (sku?.price.toFixed(2) ?? null)
    return [{ index, skuId, reason, currentPrice }]
  })

const readSets = async (tx: Prisma.TransactionClient, wanted: WantedSet[]) => {
  const rows = await lockSets(
    tx,
    wanted.map(({ setId }) => setId),
  )
  return wanted.map(({ index, setId, sale, savedSkuIds }) => {
    const set = rows.get(setId)
    // ต้องเทียบเวอร์ชันก่อนตรวจของที่เลือก เพราะการแก้เซ็ตสร้างกลุ่มใหม่ทั้งหมด
    const isCurrent =
      isSetOpen(set) && (!sale || set.updatedAt.getTime() === sale.setUpdatedAt.getTime())
    if (!isCurrent) return { index, setId, sale, set, isCurrent, picks: [], skuIds: [] }

    const picks = sale ? pickOptions(set, sale.choices, index) : []
    const skuIds = sale ? picks.map(({ skuId }) => skuId) : savedSkuIds
    return { index, setId, sale, set, isCurrent, picks, skuIds: [...new Set(skuIds)] }
  })
}

type WantedSetRow = Awaited<ReturnType<typeof readSets>>[number]

const refuseSet = async (
  tx: Prisma.TransactionClient,
  { index, setId, sale, set, isCurrent, skuIds }: WantedSetRow,
  skus: Map<string, SkuRow>,
) => {
  if (!isCurrent) {
    const currentSet = sale && (await currentSetOf(tx, set))
    return [{ index, setId, reason: "SET_CHANGED", currentSet }]
  }
  const closed = skuIds.filter((skuId) => refusalOf(skus.get(skuId), null))
  return closed.length ? [{ index, setId, reason: "OPTION_UNAVAILABLE", skuIds: closed }] : []
}

/** ล็อกเซ็ตแล้ว SKU ของสิ่งที่ขายเพิ่ม ไม่ผ่านเมื่อราคาหรือสถานะไม่ตรงกับที่หน้าเว็บเห็น */
export const lockSellable = async (tx: Prisma.TransactionClient, wanted: Wanted) => {
  const sets = await readSets(tx, wanted.sets)
  const skus = await lockSkus(tx, [
    ...wanted.skus.map(({ skuId }) => skuId),
    ...sets.flatMap(({ skuIds }) => skuIds),
  ])

  const refused: { index: number }[] = refuseSkus(wanted.skus, skus)
  for (const set of sets) refused.push(...(await refuseSet(tx, set, skus)))
  if (refused.length) {
    throw new AppError(409, "ราคาหรือสถานะของสินค้าเปลี่ยนไปแล้ว กรุณาตรวจสอบรายการ", undefined, {
      items: refused.sort((a, b) => a.index - b.index),
    })
  }
  return { skus, sets: new Map(sets.map(({ index, set, picks }) => [index, { set: set!, picks }])) }
}

const snapshotOf = (sku: SkuRow) => ({
  name: sku.product.name,
  variantLabel: variantLabel(sku) || null,
  skuCode: sku.sku,
})

/**
 * คัดลอกชื่อและราคาลงรายการ แก้สินค้าหรือเซ็ตทีหลังออเดอร์เก่าจึงไม่เปลี่ยน
 * `index` คือตำแหน่งเดียวกับที่ส่งให้ `lockSellable`
 */
export const toLine = (
  item: OrderItemInput,
  index: number,
  { skus, sets }: Awaited<ReturnType<typeof lockSellable>>,
) => {
  const empty = {
    skuId: null,
    setId: null,
    skuCode: null,
    variantLabel: null,
    imagePaths: [],
    components: [],
  }
  const { quantity } = item
  if (item.type === "CUSTOM") {
    return { ...empty, ...item, unitPrice: new Prisma.Decimal(item.unitPrice) }
  }
  if (item.type === "SKU") {
    const sku = skus.get(item.skuId)!
    return {
      ...empty,
      type: item.type,
      skuId: sku.id,
      ...snapshotOf(sku),
      unitPrice: sku.price,
      quantity,
    }
  }
  const { set, picks } = sets.get(index)!
  return {
    ...empty,
    type: item.type,
    setId: set.id,
    name: set.name,
    unitPrice: setPriceOf(set.price, picks),
    quantity,
    components: picks.map((pick, sortOrder) => {
      const sku = skus.get(pick.skuId)!
      return { ...pick, ...snapshotOf(sku), listPrice: sku.price, sortOrder }
    }),
  }
}

/** การตัดหรือคืนสต็อกเขียนทีละ SKU จึงต้องจำกัดให้เสร็จทันเวลาของ transaction */
const MAX_ORDER_SKUS = 50

type LineSkus = { skuId: string | null; components: { skuId: string }[] }

export const assertSkuLimit = (lines: LineSkus[]) => {
  const skuIds = lines.flatMap(({ skuId, components }) => [
    ...(skuId ? [skuId] : []),
    ...components.map((component) => component.skuId),
  ])
  if (new Set(skuIds).size > MAX_ORDER_SKUS) {
    throw new AppError(400, `1 ออเดอร์มีสินค้าไม่ซ้ำกันได้ไม่เกิน ${MAX_ORDER_SKUS} แบบ รวมของในเซ็ต`, "items")
  }
}

export const customerFieldsOf = async (
  tx: Prisma.TransactionClient,
  body: CreateOrder | UpdateOrder,
) => {
  if (body.customerId) {
    const { name, phone } = await tx.customer.findUniqueOrThrow({
      where: { id: body.customerId },
      select: { name: true, phone: true },
    })
    return { customerId: body.customerId, customerName: name, customerPhone: phone }
  }
  return body.fulfillment === "PICKUP"
    ? { customerName: body.customerName, customerPhone: body.customerPhone }
    : {}
}

export const totalsOf = (
  lines: { unitPrice: Prisma.Decimal; quantity: number }[],
  discount: Prisma.Decimal,
  deliveryFee: Prisma.Decimal,
) => {
  const totals = orderTotals({ lines, discount, deliveryFee })
  if (totals.itemsTotal.gt(MAX_AMOUNT) || totals.total.gt(MAX_AMOUNT)) {
    throw new AppError(400, "ยอดรวมของออเดอร์สูงเกินกว่าที่ระบบรองรับ", "items")
  }
  if (discount.gt(totals.itemsTotal)) {
    throw new AppError(400, "ส่วนลดต้องไม่เกินราคารวมของรายการ", "discount")
  }
  return totals
}

export const deliveryFieldsOf = (body: CreateOrder | UpdateOrder) =>
  body.fulfillment === "DELIVERY"
    ? {
        recipientName: body.recipientName,
        recipientPhone: body.recipientPhone,
        address: body.address,
        postalCode: body.postalCode,
        deliveryFee: new Prisma.Decimal(body.deliveryFee),
      }
    : { deliveryFee: new Prisma.Decimal(0) }
