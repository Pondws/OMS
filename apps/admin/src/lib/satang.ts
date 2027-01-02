/** รูปแบบเดียวกับที่ API รับ */
const MONEY = /^\d{1,10}(\.\d{1,2})?$/

export const isMoney = (text: string) => MONEY.test(text.trim())

/**
 * จำนวนเงินเป็นสตางค์ ใช้คำนวณยอดที่แสดงก่อนบันทึก ข้อความที่ไม่ใช่จำนวนเงินได้ 0
 * ใช้ BigInt เพราะราคาสูงสุดคูณจำนวนสูงสุดเกินเลขจำนวนเต็มที่ number เก็บได้แม่นยำ
 */
export const toSatang = (text: string) => {
  if (!isMoney(text)) return BigInt(0)
  const [baht, satang = ""] = text.trim().split(".")
  return BigInt(baht + satang.padEnd(2, "0"))
}

/** รูปแบบเดียวกับจำนวนเงินจาก API ใช้กับ `formatBaht` ได้ */
export const satangToText = (satang: bigint): string => {
  if (satang < BigInt(0)) return `-${satangToText(-satang)}`
  const digits = satang.toString().padStart(3, "0")
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`
}
