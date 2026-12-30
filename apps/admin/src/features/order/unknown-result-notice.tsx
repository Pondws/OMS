import { useEffect, useRef, type ReactNode } from "react"

import { Button } from "@/components/ui/button"

type Props = {
  title: string
  /** อธิบายว่าส่งอีกครั้งหรือแก้ต่อแล้วจะเกิดอะไรขึ้น */
  children: ReactNode
  isSending: boolean
  /** จำนวนครั้งที่ส่งแล้วไม่รู้ผล */
  attempts: number
  onResend: () => void
  onEdit: () => void
}

export function UnknownResultNotice({
  title,
  children,
  isSending,
  attempts,
  onResend,
  onEdit,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)
  // ส่งซ้ำแล้วไม่รู้ผลอีก ต้องพากลับมาอ่านใหม่ เพราะปุ่มที่กดเสียโฟกัสไปตอนกำลังส่ง
  useEffect(() => ref.current?.focus(), [attempts])

  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="space-y-3 rounded-md border border-warning bg-warning-soft p-4 text-sm outline-none"
    >
      <div className="space-y-1">
        <p className="font-semibold text-warning">{title}</p>
        {attempts > 1 && <p>ส่งไปแล้ว {attempts} ครั้ง ยังไม่ได้รับคำตอบจากระบบ</p>}
        {children}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={isSending} onClick={onResend}>
          {isSending ? "กำลังส่ง..." : "ส่งอีกครั้ง"}
        </Button>
        <Button variant="outline" disabled={isSending} onClick={onEdit}>
          แก้ไขออเดอร์
        </Button>
      </div>
    </div>
  )
}
