import type { ClipboardEvent } from "react"

/**
 * schema ตัดช่องว่างหัวท้ายก่อนนับความยาว แต่ `maxLength` นับรวม ข้อความที่คัดลอกติดช่องว่างมาจึงขาดท้ายได้
 */
export const pasteTrimmed = (
  event: ClipboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  maxLength: number | undefined,
) => {
  const text = event.clipboardData.getData("text")
  const trimmed = text.trim()
  if (maxLength === undefined || text.length <= maxLength || text === trimmed) return
  event.preventDefault()
  // วิธีเดียวที่ยังย้อนกลับด้วย Ctrl+Z ได้ และเบราว์เซอร์ตัดตาม maxLength ให้เหมือนการวางปกติ
  document.execCommand("insertText", false, trimmed)
}
