import { Ban, Check } from "lucide-react"

import { formatThaiDateTime } from "@/lib/day"
import { cn } from "@/lib/utils"

import { ORDER_STATUS_TEXT } from "./order.const"
import { findCancellation, getOrderSteps, type OrderStep } from "./order.display"
import type { OrderType } from "./order.types"

const STATE_TEXT: Record<OrderStep["state"], string> = {
  done: "ผ่านแล้ว",
  current: "ขั้นตอนนี้",
  upcoming: "ยังไม่ถึง",
}

function CancelledNotice({ activities }: { activities: OrderType.Activity[] }) {
  const cancellation = findCancellation(activities)

  return (
    <section
      aria-label="ออเดอร์ถูกยกเลิก"
      className="flex items-start gap-3 rounded-md border bg-muted p-4"
    >
      <Ban className="mt-0.5 size-5 shrink-0 text-muted-foreground-strong" aria-hidden />
      <div className="min-w-0 text-sm wrap-anywhere">
        <p className="text-base font-semibold">ออเดอร์นี้ถูกยกเลิก</p>
        {cancellation && (
          <>
            <p className="text-muted-foreground-strong">
              {cancellation.createdBy?.name ?? "ไม่พบบัญชีผู้ทำ"} ·{" "}
              {formatThaiDateTime(cancellation.createdAt)}
            </p>
            {cancellation.note && (
              <p className="mt-1 whitespace-pre-line">เหตุผล: {cancellation.note}</p>
            )}
          </>
        )}
      </div>
    </section>
  )
}

export function OrderProgress({ order }: { order: OrderType.Detail }) {
  if (order.status === "CANCELLED") return <CancelledNotice activities={order.activities} />

  return (
    <ol aria-label="ขั้นตอนของออเดอร์" className="flex rounded-md border bg-card p-4">
      {getOrderSteps(order).map(({ status, state }, index) => (
        <li
          key={status}
          aria-current={state === "current" ? "step" : undefined}
          className="relative flex min-w-0 flex-1 flex-col items-center gap-2 text-center text-sm"
        >
          {index > 0 && (
            <span
              aria-hidden
              className={cn(
                "absolute top-3.5 right-1/2 h-0.5 w-full",
                state === "upcoming" ? "bg-border" : "bg-primary",
              )}
            />
          )}
          <span
            aria-hidden
            className={cn(
              "relative flex size-7 items-center justify-center rounded-full border-2 text-xs font-semibold",
              state === "done" && "border-primary bg-primary text-primary-foreground",
              state === "current" && "border-primary bg-background text-link",
              state === "upcoming" && "border-border bg-background text-muted-foreground",
            )}
          >
            {state === "done" ? <Check className="size-4" /> : index + 1}
          </span>
          <span
            className={cn(
              state === "current" && "font-semibold text-link",
              state === "upcoming" && "text-muted-foreground",
            )}
          >
            {status === "PENDING" ? "รับออเดอร์" : ORDER_STATUS_TEXT[status]}
            <span className="sr-only"> ({STATE_TEXT[state]})</span>
          </span>
        </li>
      ))}
    </ol>
  )
}
