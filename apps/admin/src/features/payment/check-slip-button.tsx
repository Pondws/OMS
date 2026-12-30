"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { formatBaht } from "@/lib/format-money"
import { formatOrderNumber } from "@/lib/order-ref"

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
      aria-label={`${isOpening ? "กำลังเปิดสลิป" : "ตรวจสลิป"} ออเดอร์ ${formatOrderNumber(order.number)} ${formatBaht(amount)}`}
      // กดซ้ำได้ เพราะอาจกดรายการอื่นไปแล้วกลับมาเลือกรายการนี้
      aria-busy={isOpening}
      onClick={async (event) => {
        // แถวพาไปหน้าออเดอร์
        event.stopPropagation()
        setIsOpening(true)
        await onOpen(id, event.currentTarget)
        setIsOpening(false)
      }}
    >
      {isOpening ? "กำลังเปิด…" : "ตรวจสลิป"}
    </Button>
  )
}
