"use client"

import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"

type Props = {
  isSending: boolean
  onResend: () => void
}

export function UnknownPaymentNotice({ isSending, onResend }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  // ปุ่มที่กดเสียโฟกัสไปตอนกำลังส่ง ต้องพากลับมาอ่านทุกครั้งที่ยังไม่รู้ผล
  useEffect(() => {
    if (!isSending) ref.current?.focus()
  }, [isSending])

  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="space-y-3 rounded-md border border-warning bg-warning-soft p-4 text-sm outline-none"
    >
      <div className="space-y-1">
        <p className="font-semibold text-warning">ยังไม่รู้ว่าบันทึกสำเร็จหรือไม่</p>
        <p>กดส่งอีกครั้งเพื่อตรวจสอบ ถ้าครั้งก่อนสำเร็จแล้วจะไม่เกิดรายการซ้ำ</p>
        <p>ถ้าปิดกล่องนี้ ให้ดูในรายการเงินก่อนว่ามีรายการนี้แล้วหรือยัง อย่าเพิ่งบันทึกใหม่</p>
      </div>
      <Button type="button" disabled={isSending} onClick={onResend}>
        {isSending ? "กำลังส่ง..." : "ส่งอีกครั้ง"}
      </Button>
    </div>
  )
}
