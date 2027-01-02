import { toSatang } from "@/lib/satang"

import type { ProductSetFormValues, SetGroupValues } from "./product-set.schema"

// ต้องตรงกับ product-set.rules.ts ของ API
type PickRule = {
  pickCount: number
  /** null = เลือกแบบเดิมซ้ำได้ไม่จำกัด */
  maxPerOption: number | null
}

/** ช่องจำนวนรับเฉพาะตัวเลข ช่องว่างคือ 0 */
export const toCount = (text: string) => Number(text) || 0

/** ของตายตัวและการเลือก 1 ชิ้นไม่มีเรื่องซ้ำ ฟอร์มซ่อนช่องไว้ ค่าที่ค้างจึงไม่มีผล */
export const getPickRule = ({
  kind,
  pickCount,
  canRepeat,
  maxPerOption,
}: Omit<SetGroupValues, "name" | "options">): PickRule => {
  const count = toCount(pickCount)
  if (kind === "FIXED" || count <= 1) return { pickCount: count, maxPerOption: null }
  if (!canRepeat) return { pickCount: count, maxPerOption: 1 }
  return { pickCount: count, maxPerOption: maxPerOption === "" ? null : toCount(maxPerOption) }
}

/** มีตัวเลือกพอให้เลือกครบหรือไม่ */
export const canFill = ({ pickCount, maxPerOption }: PickRule, optionCount: number) =>
  optionCount * (maxPerOption ?? pickCount) >= pickCount

/** ตำแหน่งของตัวเริ่มต้นเมื่อเลือกได้ 1 ชิ้น -1 = ยังไม่ตั้ง */
export const getSingleDefault = ({ options }: Pick<SetGroupValues, "options">) => {
  const quantities = options.map(({ defaultQuantity }) => toCount(defaultQuantity))
  const total = quantities.reduce((sum, quantity) => sum + quantity, 0)
  return total === 1 ? quantities.indexOf(1) : -1
}

/** จำนวนเริ่มต้นที่มีผลจริงของแต่ละตัวเลือก */
export const getDefaults = (group: Pick<SetGroupValues, "kind" | "pickCount" | "options">) => {
  if (group.kind === "FIXED") return group.options.map(() => 0)
  if (toCount(group.pickCount) === 1) {
    const selected = getSingleDefault(group)
    return group.options.map((_, index) => (index === selected ? 1 : 0))
  }
  return group.options.map(({ defaultQuantity }) => toCount(defaultQuantity))
}

const ZERO = BigInt(0)

/** ผลรวมที่มากที่สุดเมื่อเลือกครบ null = ตัวเลือกไม่พอ */
const highestTotal = ({ pickCount, maxPerOption }: PickRule, values: bigint[]) => {
  if (pickCount < 1 || !canFill({ pickCount, maxPerOption }, values.length)) return null

  let left = pickCount
  let total = ZERO
  for (const value of [...values].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))) {
    const count = Math.min(left, maxPerOption ?? pickCount)
    total += value * BigInt(count)
    left -= count
  }
  return total
}

/**
 * ตัวเลขช่วยตั้งราคาของสิ่งที่กรอกอยู่ เป็นสตางค์ null = ยังคิดไม่ได้
 * ไม่นับตัวเลือกที่ลบแล้ว เพราะต้องเอาออกก่อนบันทึก
 */
export const getPriceSummary = ({
  price,
  groups,
}: Pick<ProductSetFormValues, "price" | "groups">) => {
  const totalOf = (valueOf: (price: bigint, extraPrice: bigint) => bigint) =>
    groups.reduce<bigint | null>(
      (sum, group) => {
        const total = highestTotal(
          getPickRule(group),
          group.options
            .filter(({ unavailableReason }) => unavailableReason !== "DELETED")
            .map((option) =>
              valueOf(
                toSatang(option.price),
                group.kind === "FIXED" ? ZERO : toSatang(option.extraPrice),
              ),
            ),
        )
        return sum === null || total === null ? null : sum + total
      },
      groups.length ? ZERO : null,
    )

  const maxSeparate = totalOf((separate) => separate)
  const minSeparate = totalOf((separate) => -separate)
  // ส่วนที่แพงกว่าซื้อแยกมากที่สุด คือแบบที่ประหยัดน้อยที่สุด
  const leastSaved = totalOf((separate, extra) => extra - separate)
  const mostAdded = totalOf((_, extra) => extra)
  const setPrice = toSatang(price)
  const hasPrice = setPrice > ZERO

  return {
    minSeparate: minSeparate === null ? null : -minSeparate,
    maxSeparate,
    minSaving: hasPrice && leastSaved !== null ? -(leastSaved + setPrice) : null,
    maxPrice: hasPrice && mostAdded !== null ? mostAdded + setPrice : null,
  }
}
