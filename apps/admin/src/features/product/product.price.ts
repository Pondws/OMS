const formatAmount = (price: string) => {
  const amount = Number(price)
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })
}

/** ราคาจาก API เป็น string ทศนิยม 2 ตำแหน่ง และเป็น null เมื่อสินค้าไม่มี SKU */
export const formatPriceRange = (min: string | null, max: string | null) => {
  if (min === null || max === null) return "–"
  return min === max ? `฿${formatAmount(min)}` : `฿${formatAmount(min)}–${formatAmount(max)}`
}
