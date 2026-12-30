import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"

type Props = {
  isSending: boolean
  /** จำนวนครั้งที่ส่งแล้วไม่รู้ผล */
  attempts: number
  onResend: () => void
  onEdit: () => void
}

export function UnknownResultNotice({ isSending, attempts, onResend, onEdit }: Props) {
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
        <p className="font-semibold text-warning">ยังไม่รู้ว่าสร้างออเดอร์สำเร็จหรือไม่</p>
        {attempts > 1 && <p>ส่งไปแล้ว {attempts} ครั้ง ยังไม่ได้รับคำตอบจากระบบ</p>}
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
