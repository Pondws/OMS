/** จำนวนเงินจาก API เป็น string ทศนิยม 2 ตำแหน่ง ใช้แสดงผลเท่านั้น ห้ามนำไปคำนวณต่อ */
export const formatAmount = (value: string) => {
  const amount = Number(value)
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })
}

export const formatBaht = (value: string) => `฿${formatAmount(value)}`
