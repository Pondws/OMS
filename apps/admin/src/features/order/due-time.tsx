"use client"

import { TriangleAlert } from "lucide-react"

import { useNow } from "@/hooks/use-now"
import { formatThaiDateTime } from "@/lib/day"

import { isOverdue } from "./order.display"
import type { OrderType } from "./order.types"

type Props = {
  order: Pick<OrderType.ListItem, "dueAt" | "status">
  /** แสดงคำว่าเลยกำหนด ไม่ใส่ = มีแค่ไอคอน ส่วนโปรแกรมอ่านหน้าจอยังได้ยิน */
  showText?: boolean
}

export function DueTime({ order, showText = false }: Props) {
  const now = useNow()
  const text = <span className="tabular-nums">{formatThaiDateTime(order.dueAt)}</span>
  if (!isOverdue(order, now)) return text

  return (
    <span
      title="เลยกำหนด"
      className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap text-destructive"
    >
      <TriangleAlert className="size-4 shrink-0" aria-hidden />
      {text}
      <span className={showText ? undefined : "sr-only"}>เลยกำหนด</span>
    </span>
  )
}
