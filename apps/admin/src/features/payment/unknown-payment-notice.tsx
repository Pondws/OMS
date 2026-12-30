"use client"

import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"

type Props = {
  isSending: boolean
  /** เหตุผลที่ส่งซ้ำแล้วถูกปฏิเสธ */
  error?: string
  onResend: () => void
}

export function UnknownPaymentNotice({ isSending, error, onResend }: Props) {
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
        {error && (
          <>
            <p className="font-medium text-destructive">ส่งซ้ำไม่ผ่าน: {error}</p>
            <p>
              ครั้งก่อนอาจบันทึกไปแล้ว ดูในรายการเงินก่อน ถ้าไม่มีรายการนี้และส่งซ้ำไม่ได้อีก ให้โหลดหน้าใหม่แล้วบันทึกใหม่
            </p>
          </>
        )}
      </div>
      <Button type="button" disabled={isSending} onClick={onResend}>
        {isSending ? "กำลังส่ง..." : "ส่งอีกครั้ง"}
      </Button>
    </div>
  )
}
