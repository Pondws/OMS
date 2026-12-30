import { formatAmount, formatBaht } from "@/lib/format-money"

/** ราคาจาก API เป็น string ทศนิยม 2 ตำแหน่ง และเป็น null เมื่อสินค้าไม่มี SKU */
export const formatPriceRange = (min: string | null, max: string | null) => {
  if (min === null || max === null) return "–"
  return min === max ? formatBaht(min) : `${formatBaht(min)}–${formatAmount(max)}`
}
