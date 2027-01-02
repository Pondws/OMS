import type { OrderStatus, Prisma } from "../../../generated/prisma/client"
import { lockStock, writeStock } from "../inventory/stock"
import type { Actor } from "../payment/order-ledger"
import { formatStockLines, type StockLine } from "./order.status"

type Tx = Prisma.TransactionClient

const stockLineSelect = {
  skuId: true,
  name: true,
  variantLabel: true,
  skuCode: true,
  quantity: true,
} as const

export const stockItemSelect = {
  ...stockLineSelect,
  components: { orderBy: { sortOrder: "asc" }, select: stockLineSelect },
} satisfies Prisma.OrderItemSelect

type StockItem = Prisma.OrderItemGetPayload<{ select: typeof stockItemSelect }>
type StockOrder = { id: string; status: OrderStatus; items: StockItem[] }

const labelOf = ({
  name,
  variantLabel,
  skuCode,
}: Pick<StockItem, "name" | "variantLabel" | "skuCode">) =>
  [name, variantLabel && `(${variantLabel})`, skuCode].filter(Boolean).join(" ")

/** จำนวนของที่เลือกในเซ็ตเก็บเป็นต่อ 1 เซ็ต */
const stockPartsOf = ({ components, ...item }: StockItem) => [
  item,
  ...components.map((component) => ({
    ...component,
    quantity: component.quantity * item.quantity,
  })),
]

/** SKU เดียวกันอยู่ได้หลายบรรทัดและหลายเซ็ต ต้องรวมก่อน ไม่งั้นแต่ละบรรทัดดูเหมือนของพอ */
const mergeItems = (items: StockItem[]) => {
  const merged = new Map<string, { label: string; quantity: number }>()
  for (const item of items.flatMap(stockPartsOf)) {
    if (!item.skuId) continue
    const quantity = (merged.get(item.skuId)?.quantity ?? 0) + item.quantity
    merged.set(item.skuId, { label: labelOf(item), quantity })
  }
  return merged
}

/** จำนวนที่ตัดไปและยังไม่ได้คืนของออเดอร์นี้ */
const getCutQuantities = async (client: Tx, orderId: string) => {
  const rows = await client.stockMovement.groupBy({
    by: ["skuId"],
    where: { orderId },
    _sum: { delta: true },
  })
  return new Map(rows.map(({ skuId, _sum }) => [skuId, -(_sum.delta ?? 0)]))
}

const readStock = async (client: Tx, skuIds: string[]) => {
  const skus = await client.productSku.findMany({
    where: { id: { in: skuIds } },
    select: {
      id: true,
      stock: true,
      deletedAt: true,
      product: { select: { deletedAt: true } },
    },
    orderBy: [{ productId: "asc" }, { id: "asc" }],
  })
  return skus.map(({ id, stock, deletedAt, product }) => ({
    id,
    stock,
    isDeleted: !!(deletedAt ?? product.deletedAt),
  }))
}

/**
 * สิ่งที่ต้องตัด หรือที่ตัดไปแล้วเมื่อออเดอร์พร้อมส่ง เรียงตามลำดับที่ต้องล็อก
 * ส่ง `lock` เมื่อจะแก้สต็อกต่อ โดยต้องล็อกออเดอร์ก่อนแล้ว
 */
export const getStockLines = async (
  client: Tx,
  { id, status, items }: StockOrder,
  { lock = false } = {},
): Promise<StockLine[]> => {
  const merged = mergeItems(items)
  if (status === "READY") {
    const cut = await getCutQuantities(client, id)
    for (const [skuId, line] of merged) {
      // ของที่ข้ามการคืนเพราะ SKU ถูกลบยังค้างอยู่ในผลรวม ถ้า SKU ถูกเพิ่มกลับ สต็อกตั้งต้นใหม่นับของนั้นไปแล้ว
      // รอบล่าสุดตัดไม่เกินจำนวนในออเดอร์ และรายการแก้ไม่ได้ระหว่างพร้อมส่ง จึงคืนได้ไม่เกินนี้
      const quantity = Math.min(cut.get(skuId) ?? 0, line.quantity)
      if (quantity > 0) line.quantity = quantity
      else merged.delete(skuId)
    }
  }
  if (!merged.size) return []

  const skuIds = [...merged.keys()]
  const skus = await (lock ? lockStock(client, skuIds) : readStock(client, skuIds))
  return skus.map(({ id: skuId, stock, isDeleted }) => ({
    skuId,
    stock,
    isDeleted,
    ...merged.get(skuId)!,
  }))
}

type Move = "CUT" | "RETURN" | "DAMAGED"

/**
 * `lines` ต้องได้มาจาก `getStockLines` ที่ล็อกแล้วใน transaction เดียวกัน
 * `movedAt` คือ `updatedAt` ใหม่ของออเดอร์ การตรวจคำขอซ้ำเทียบเวลานี้กับเวอร์ชันที่หน้าเว็บเห็น
 */
export const moveStock = async (
  tx: Tx,
  actor: Actor,
  order: { id: string; number: number },
  lines: StockLine[],
  move: Move,
  movedAt: Date,
) => {
  const base = {
    note: `ออเดอร์ #${order.number}`,
    userId: actor.id,
    orderId: order.id,
    createdAt: movedAt,
  }
  for (const { skuId, quantity, stock, isDeleted } of lines) {
    if (isDeleted) continue
    if (move === "CUT") {
      await writeStock(tx, stock, { ...base, skuId, reason: "SALE", delta: -quantity })
      continue
    }
    const returned = await writeStock(tx, stock, {
      ...base,
      skuId,
      reason: "RETURN",
      delta: quantity,
    })
    // คืนก่อนแล้วค่อยตัดเป็นของเสีย ประวัติจะได้ไม่บอกว่าขายไปแล้ว
    if (move === "DAMAGED") {
      await writeStock(tx, returned.stock, {
        ...base,
        skuId,
        reason: "DAMAGED",
        delta: -quantity,
        // ประวัติเรียงตามเวลา ถ้าเท่ากับรายการคืน สองรายการนี้อาจสลับกัน
        createdAt: new Date(movedAt.getTime() + 1),
      })
    }
  }

  const skipped = lines.filter(({ isDeleted }) => isDeleted)
  if (!skipped.length) return
  await tx.orderActivity.create({
    data: {
      orderId: order.id,
      type: "STOCK_SKIPPED",
      note: `${move === "CUT" ? "ไม่ได้ตัด" : "ไม่ได้คืน"} ${formatStockLines(skipped)}`,
      createdById: actor.id,
    },
    select: { id: true },
  })
}
