import { z } from "zod"

const stockStatus = z.enum(["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK"])

// ต้องตรงกับ enum StockMovementReason ใน schema.prisma ของ API
const reason = z.enum(["INITIAL", "RESTOCK", "SALE", "RETURN", "DAMAGED", "COUNT_CORRECTION"])

const meta = z.object({ total: z.number(), totalPages: z.number() })

const item = z.object({
  /** id ของ SKU */
  id: z.string(),
  sku: z.string(),
  stock: z.number(),
  /** จำนวนในออเดอร์ที่ยังไม่ได้ตัดสต็อก มากกว่าสต็อกได้ */
  reserved: z.number(),
  stockStatus,
  /** สถานะขาย เป็น ACTIVE เมื่อทั้งสินค้าและ SKU เปิดขาย */
  status: z.enum(["ACTIVE", "INACTIVE"]),
  product: z.object({ id: z.string(), name: z.string(), coverUrl: z.string().nullable() }),
  /** เช่น "ดำ / M" ถ้าไม่มีตัวเลือกเป็น "" */
  variantLabel: z.string(),
})

const movement = z.object({
  id: z.string(),
  delta: z.number(),
  stockAfter: z.number(),
  reason,
  note: z.string().nullable(),
  createdById: z.string().nullable(),
  createdAt: z.iso.datetime(),
})

const movementRow = movement.omit({ createdById: true }).extend({
  /** isDeleted เป็นจริงเมื่อ SKU หรือสินค้าถูกลบ */
  sku: z.object({ id: z.string(), code: z.string(), isDeleted: z.boolean() }),
  product: z.object({ id: z.string(), name: z.string() }),
  variantLabel: z.string(),
  createdBy: z.object({ id: z.string(), name: z.string() }).nullable(),
  /** null = ไม่ได้มาจากออเดอร์ หรือผู้ใช้ไม่มีสิทธิ์ดูออเดอร์ */
  order: z.object({ id: z.string(), number: z.number() }).nullable(),
})

const filteredSku = z.object({
  id: z.string(),
  code: z.string(),
  isDeleted: z.boolean(),
  productName: z.string(),
  variantLabel: z.string(),
})

const detail = item.extend({ recentMovement: z.array(movement), movementCount: z.number() })

const adjustResult = z.object({ skuId: z.string(), stock: z.number(), stockStatus, movement })

/** เฉพาะ SKU ที่เปิดขาย low ไม่รวมที่หมดแล้ว */
const counts = z.object({ low: z.number(), out: z.number() })

export const inventoryResponse = {
  counts: z.object({ data: counts }),
  list: z.object({ data: z.array(item), meta }),
  detail: z.object({ data: detail }),
  adjust: z.object({ data: adjustResult }),
  movements: z.object({
    data: z.array(movementRow),
    meta,
    /** null เมื่อไม่ได้กรอง SKU หรือไม่มี SKU นั้น */
    filteredSku: filteredSku.nullable(),
  }),
}

export type CountsResponse = z.infer<typeof counts>
export type ItemResponse = z.infer<typeof item>
export type MovementResponse = z.infer<typeof movement>
export type MovementRowResponse = z.infer<typeof movementRow>
export type FilteredSkuResponse = z.infer<typeof filteredSku>
