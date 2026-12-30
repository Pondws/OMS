import type { CustomerType } from "./customer.types"

// ต้องตรงกับ customer.schema.ts ของ API
const PHONE = /^[0-9]{9,10}$/

/** เบอร์ที่คัดลอกมาอาจใช้ขีดแบบอื่น เช่น – จึงตัดทุกแบบ */
export const stripPhone = (value: string) => value.replace(/[\s\p{Pd}]/gu, "")

export const isPhone = (value: string) => PHONE.test(value)

export const formatPhone = (phone: string) => {
  if (!isPhone(phone)) return phone
  if (phone.length === 10) return phone.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1-$2-$3")
  // เบอร์บ้าน 9 หลัก กรุงเทพฯ ใช้รหัส 02 ส่วนจังหวัดอื่นใช้รหัส 3 หลัก
  return phone.startsWith("02")
    ? phone.replace(/^(\d{2})(\d{3})(\d{4})$/, "$1-$2-$3")
    : phone.replace(/^(\d{3})(\d{3})(\d{3})$/, "$1-$2-$3")
}

/** ค้นไม่เจอแล้วกดเพิ่ม จะได้ไม่ต้องพิมพ์คำเดิมอีก */
export const getInitialFromSearch = (search: string): CustomerType.Initial => {
  const digits = stripPhone(search)
  if (/^[0-9]+$/.test(digits)) return { phone: digits }
  return search.includes("@") ? { email: search } : { name: search }
}
