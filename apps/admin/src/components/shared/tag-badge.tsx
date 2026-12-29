import type { ReactNode } from "react"

/** ใช้สีตายตัว เพราะพื้นแท็กเป็นสีอ่อนเสมอ ตัวอักษรจึงต้องไม่เปลี่ยนตามธีม */
export const TAG_TEXT_COLOR = "#30343b"

type Props = {
  color: string
  children: ReactNode
}

export function TagBadge({ color, children }: Props) {
  return (
    <span
      // เส้นขอบทำให้ยังเห็นรูปทรงในโหมดบังคับสี ซึ่งไม่แสดงสีพื้น
      className="inline-block max-w-full truncate rounded-full border border-black/10 px-2.5 py-0.5 align-middle text-xs font-medium"
      style={{ backgroundColor: color, color: TAG_TEXT_COLOR }}
    >
      {children}
    </span>
  )
}
