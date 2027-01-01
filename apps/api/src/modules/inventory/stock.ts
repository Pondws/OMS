import { Prisma, StockMovementReason } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { MAX_STOCK_QUANTITY } from "./inventory.schema"
import { movementSelect } from "./inventory.select"

type StockWrite = {
  skuId: string
  reason: StockMovementReason
  /** จำนวนที่เปลี่ยน หรือฟังก์ชันที่คำนวณจากสต็อกจริงหลังล็อกแถวแล้ว */
  delta: number | ((currentStock: number) => number)
  note?: string | null
  userId?: string | null
  orderId?: string
  /** ไม่ส่ง = เวลาปัจจุบัน */
  createdAt?: Date
}

/** มาจากออเดอร์ต้องล็อกหลาย SKU พร้อมกันก่อน จึงใช้ `lockStock` กับ `writeStock` แทน */
export type StockChange = Omit<StockWrite, "orderId" | "createdAt">

export type LockedStock = { id: string; stock: number; isDeleted: boolean }

/** คืนเฉพาะ SKU ที่มีอยู่ เรียงตามลำดับที่ล็อก */
export const lockStock = async (tx: Prisma.TransactionClient, skuIds: string[]) => {
  // กันสินค้าถูกลบระหว่างปรับ ต้องล็อกก่อน SKU ลำดับเดียวกับการแก้สินค้า ไม่งั้นจะรอกันเป็นวง
  // แยกคำสั่งเพื่อให้คำสั่งถัดไปอ่าน deleted_at หลังรอล็อกแล้ว
  await tx.$queryRaw`
    SELECT p.id
    FROM product p
    WHERE p.id IN (SELECT product_id FROM product_sku WHERE id = ANY(${skuIds}::uuid[]))
    ORDER BY p.id
    FOR KEY SHARE OF p
  `
  // ลำดับเดียวกับการสร้างออเดอร์ สองงานที่มี SKU ร่วมกันจึงไม่รอกันเป็นวง
  return tx.$queryRaw<LockedStock[]>`
    SELECT s.id, s.stock, COALESCE(s.deleted_at, p.deleted_at) IS NOT NULL AS "isDeleted"
    FROM product_sku s
    JOIN product p ON p.id = s.product_id
    WHERE s.id = ANY(${skuIds}::uuid[])
    ORDER BY s.product_id, s.id
    FOR UPDATE OF s
  `
}

/** ผู้เรียกต้องล็อกด้วย `lockStock` แล้ว และ `currentStock` ต้องเป็นค่าหลังล็อก */
export const writeStock = async (
  tx: Prisma.TransactionClient,
  currentStock: number,
  change: StockWrite,
) => {
  const delta = typeof change.delta === "function" ? change.delta(currentStock) : change.delta
  const stockAfter = currentStock + delta

  if (delta === 0) throw new AppError(409, "จำนวนที่นับได้ตรงกับระบบอยู่แล้ว ไม่ต้องปรับ")
  if (stockAfter < 0) throw new AppError(409, `สต็อกมีแค่ ${currentStock} ชิ้น ลดได้ไม่เกินนี้`)
  // เช็กเฉพาะตอนเพิ่ม ของเดิมที่เกินอยู่แล้วจึงยังปรับลดได้
  if (delta > 0 && stockAfter > MAX_STOCK_QUANTITY) {
    const max = MAX_STOCK_QUANTITY.toLocaleString("en-US")
    throw new AppError(409, `สต็อกหลังปรับต้องไม่เกิน ${max} ชิ้น`)
  }

  await tx.productSku.update({
    where: { id: change.skuId },
    data: { stock: stockAfter },
  })
  const movement = await tx.stockMovement.create({
    data: {
      skuId: change.skuId,
      delta,
      stockAfter,
      reason: change.reason,
      note: change.note || null,
      createdById: change.userId ?? null,
      orderId: change.orderId,
      createdAt: change.createdAt,
    },
    select: movementSelect,
  })

  return { stock: stockAfter, movement }
}

/** ปรับสต็อกพร้อมบันทึกประวัติ ต้องเรียกใน transaction */
export const changeStock = async (tx: Prisma.TransactionClient, change: StockChange) => {
  const [sku] = await lockStock(tx, [change.skuId])
  if (!sku || sku.isDeleted) throw new AppError(404, "ไม่พบ SKU นี้")
  return writeStock(tx, sku.stock, change)
}
