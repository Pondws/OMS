import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"

type Props = {
  isSending: boolean
  onResend: () => void
  onEdit: () => void
}

export function UnknownResultNotice({ isSending, onResend, onEdit }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus(), [])

  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="space-y-3 rounded-md border border-warning bg-warning-soft p-4 text-sm outline-none"
    >
      <div className="space-y-1">
        <p className="font-semibold text-warning">ยังไม่รู้ว่าสร้างออเดอร์สำเร็จหรือไม่</p>
        <p>กดส่งอีกครั้งเพื่อตรวจสอบ ถ้าครั้งก่อนสำเร็จแล้วจะไม่เกิดออเดอร์ซ้ำ</p>
        <p>ถ้าแก้ไขก่อนส่งและครั้งก่อนสำเร็จแล้ว สิ่งที่แก้จะไม่ถูกบันทึก</p>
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
