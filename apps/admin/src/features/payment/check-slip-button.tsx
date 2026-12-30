"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { formatBaht } from "@/lib/format-money"

import type { PaymentType } from "./payment.types"

export type OpenSlip = (id: string, trigger: HTMLElement) => Promise<void>

type Props = {
  payment: Pick<PaymentType.ListItem, "id" | "amount" | "order">
  onOpen: OpenSlip
}

export function CheckSlipButton({ payment: { id, amount, order }, onOpen }: Props) {
  const [isOpening, setIsOpening] = useState(false)

  return (
    <Button
      size="sm"
      aria-label={`${isOpening ? "กำลังเปิดสลิป" : "ตรวจสลิป"} ออเดอร์ #${order.number} ${formatBaht(amount)}`}
      // ไม่ใช้ disabled เพราะโฟกัสจะหลุดระหว่างโหลด
      aria-disabled={isOpening}
      onClick={async (event) => {
        // แถวพาไปหน้าออเดอร์
        event.stopPropagation()
        if (isOpening) return
        setIsOpening(true)
        await onOpen(id, event.currentTarget)
        setIsOpening(false)
      }}
    >
      {isOpening ? "กำลังเปิด…" : "ตรวจสลิป"}
    </Button>
  )
}
