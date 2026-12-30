"use client"

import { TriangleAlert } from "lucide-react"

import { useNow } from "@/hooks/use-now"
import { cn } from "@/lib/utils"

import { getDueText, isLate } from "./production.display"
import type { ProductionType } from "./production.types"

type Props = { ticket: Pick<ProductionType.Ticket, "dueAt" | "status"> }

export function TicketDue({ ticket }: Props) {
  const now = useNow()
  const late = isLate(ticket, now)
  const { day, time } = getDueText(ticket.dueAt, now)

  return (
    <p
      className={cn(
        "flex flex-wrap items-baseline gap-x-2 text-lg font-semibold",
        late && "text-destructive",
      )}
    >
      <span className="text-4xl font-bold tabular-nums">{time}</span>
      <span className="tabular-nums">{day}</span>
      {late && (
        <span className="inline-flex items-center gap-1">
          <TriangleAlert className="size-5 shrink-0" aria-hidden />
          เลยกำหนด
        </span>
      )}
    </p>
  )
}
