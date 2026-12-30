/** คืนข้อความที่ใช้ได้ หรือ null เมื่อต้องคงค่าเดิมไว้ เพราะตัดให้พอดีแล้วจะได้เลขคนละจำนวน */
export type CleanInput = (text: string) => string | null

// ต้องตรงกับรูปแบบจำนวนเงินใน satang.ts
const MONEY_DIGITS = 10
const MONEY_DECIMALS = 2

const PHONE_DIGITS = 10
const THAI_ZERO = "๐".charCodeAt(0)

const toArabicDigits = (text: string) =>
  text.replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - THAI_ZERO))

/** ลูกน้ำที่ไม่ได้คั่นหลักพัน เช่น "1250,50" ซึ่งถ้าตัดออกจะกลายเป็น 125050 */
const WRONG_COMMA = /,(?!\d{3}(?!\d))/

const cleanNumber = (text: string, maxDigits: number, maxDecimals: number) => {
  const digits = toArabicDigits(text)
  if (WRONG_COMMA.test(digits)) return null

  const [integer, decimals, ...rest] = digits.replace(/[^\d.]/g, "").split(".")
  if (rest.length > 0 || (decimals ?? "").length > maxDecimals) return null

  const trimmed = integer.replace(/^0+(?=\d)/, "")
  if (trimmed.length > maxDigits) return null
  if (decimals === undefined || maxDecimals === 0) return trimmed
  return `${trimmed || "0"}.${decimals}`
}

export const cleanInteger =
  (maxDigits = Infinity): CleanInput =>
  (text) =>
    cleanNumber(text, maxDigits, 0)

export const cleanMoney: CleanInput = (text) => cleanNumber(text, MONEY_DIGITS, MONEY_DECIMALS)

/** รหัสที่เป็นตัวเลขล้วน ศูนย์ข้างหน้ามีความหมาย */
export const cleanDigits =
  (maxDigits: number): CleanInput =>
  (text) => {
    const digits = toArabicDigits(text).replace(/\D/g, "")
    return digits.length > maxDigits ? null : digits
  }

/** ขีดและช่องว่างอยู่ต่อได้ เพราะ stripPhone ตัดออกให้ตอนบันทึก */
export const cleanPhone: CleanInput = (text) => {
  const phone = toArabicDigits(text)
    .replace(/[^\d\s\p{Pd}+]/gu, "")
    .replace(/(?!^)\+/g, "")
  const digits = phone.replace(/\D/g, "")

  if (phone.trimStart().startsWith("+")) {
    // ระบบเก็บแบบขึ้นต้นด้วย 0 จึงแปลงเมื่อเลขครบ
    const national = /^660?(\d{8,9})$/.exec(digits)?.[1]
    if (national) return `0${national}`
    return digits.length > PHONE_DIGITS + 2 ? null : phone
  }
  return digits.length > PHONE_DIGITS ? null : phone
}

/** ตำแหน่งเคอร์เซอร์หลัง `clean` โดยนับตัวที่เหลืออยู่ทางขวา เพราะตัวที่ถูกเติมหรือตัดอยู่ทางซ้าย */
export const getCleanCaret = (raw: string, caret: number, cleaned: string) => {
  const right = toArabicDigits(raw.slice(caret))
  let position = cleaned.length
  for (let i = right.length - 1; i >= 0 && position > 0; i--) {
    if (right[i] === cleaned[position - 1]) position--
  }
  return position
}
