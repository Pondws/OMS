import { Prisma, StockMovementReason } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { MAX_STOCK_QUANTITY } from "./inventory.schema"
import { movementSelect } from "./inventory.select"

export type StockChange = {
  skuId: string
  reason: StockMovementReason
  /** จำนวนที่เปลี่ยน หรือฟังก์ชันที่คำนวณจากสต็อกจริงหลังล็อกแถวแล้ว */
  delta: number | ((currentStock: number) => number)
  note?: string | null
  userId?: string | null
}

/** ปรับสต็อกพร้อมบันทึกประวัติ ต้องเรียกใน transaction */
export const changeStock = async (tx: Prisma.TransactionClient, change: StockChange) => {
  // กันสินค้าถูกลบระหว่างปรับ ต้องล็อกก่อน SKU ลำดับเดียวกับการแก้สินค้า ไม่งั้นจะรอกันเป็นวง
  // แยกคำสั่งเพื่อให้คำสั่งถัดไปอ่าน deleted_at หลังรอล็อกแล้ว
  await tx.$queryRaw`
    SELECT p.id
    FROM product p
    JOIN product_sku s ON s.product_id = p.id
    WHERE s.id = ${change.skuId}::uuid
    FOR KEY SHARE OF p
  `
  const [sku] = await tx.$queryRaw<{ stock: number; deletedAt: Date | null }[]>`
    SELECT s.stock, COALESCE(s.deleted_at, p.deleted_at) AS "deletedAt"
    FROM product_sku s
    JOIN product p ON p.id = s.product_id
    WHERE s.id = ${change.skuId}::uuid
    FOR UPDATE OF s
  `
  if (!sku || sku.deletedAt) throw new AppError(404, "ไม่พบ SKU นี้")

  const delta = typeof change.delta === "function" ? change.delta(sku.stock) : change.delta
  const stockAfter = sku.stock + delta

  if (delta === 0) throw new AppError(409, "จำนวนที่นับได้ตรงกับระบบอยู่แล้ว ไม่ต้องปรับ")
  if (stockAfter < 0) throw new AppError(409, `สต็อกมีแค่ ${sku.stock} ชิ้น ลดได้ไม่เกินนี้`)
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
    },
    select: movementSelect,
  })

  return { stock: stockAfter, movement }
}
