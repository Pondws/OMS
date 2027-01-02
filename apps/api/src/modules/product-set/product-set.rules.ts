import { Prisma, type Status } from "../../../generated/prisma/client"

type PickRule = {
  pickCount: number
  /** null = เลือกแบบเดิมซ้ำได้ไม่จำกัด */
  maxPerOption: number | null
}

type SaleState = { status: Status; deletedAt: Date | null }

export type UnavailableReason = "DELETED" | "INACTIVE"

/** null = เลือกได้ ของหมดไม่นับ เพราะรับออเดอร์ล่วงหน้าได้ */
export const unavailableReason = ({
  product,
  ...sku
}: SaleState & { product: SaleState }): UnavailableReason | null => {
  if (sku.deletedAt ?? product.deletedAt) return "DELETED"
  return sku.status === "ACTIVE" && product.status === "ACTIVE" ? null : "INACTIVE"
}

/** ของตายตัว นับตัวเลือกที่ปิดขายหรือลบแล้วด้วย กลุ่มให้เลือกจึงไม่กลายเป็นของตายตัวเอง */
export const isFixed = ({ options }: { options: unknown[] }) => options.length === 1

/** มีตัวเลือกพอให้เลือกครบหรือไม่ */
export const canFill = ({ pickCount, maxPerOption }: PickRule, optionCount: number) =>
  optionCount * (maxPerOption ?? pickCount) >= pickCount

/**
 * ประกอบได้ไม่เกินกี่เซ็ตจากจำนวนที่เหลือของแต่ละตัวเลือก
 * จำนวนเซ็ต k ใช้ได้เมื่อผลรวมของ min(ที่เหลือ, k × ที่ซ้ำได้) ไม่น้อยกว่า k × ที่ต้องเลือก
 * ถ้า k ใช้ได้ ทุกค่าที่น้อยกว่าก็ใช้ได้ จึงค้นแบบแบ่งครึ่งได้
 */
export const maxSets = ({ pickCount, maxPerOption }: PickRule, remaining: number[]) => {
  const total = remaining.reduce((sum, count) => sum + count, 0)
  let possible = 0
  let limit = Math.floor(total / pickCount)
  if (maxPerOption === null) return limit

  while (possible < limit) {
    const sets = Math.ceil((possible + limit) / 2)
    const usable = remaining.reduce((sum, count) => sum + Math.min(count, sets * maxPerOption), 0)
    if (usable >= sets * pickCount) possible = sets
    else limit = sets - 1
  }
  return possible
}

/** ผลรวมที่มากที่สุดเมื่อเลือกครบ null = ตัวเลือกไม่พอ */
export const highestTotal = (
  { pickCount, maxPerOption }: PickRule,
  values: Prisma.Decimal[],
): Prisma.Decimal | null => {
  if (!canFill({ pickCount, maxPerOption }, values.length)) return null

  let left = pickCount
  let total = new Prisma.Decimal(0)
  for (const value of [...values].sort((a, b) => b.comparedTo(a))) {
    const count = Math.min(left, maxPerOption ?? pickCount)
    total = total.plus(value.times(count))
    left -= count
  }
  return total
}
