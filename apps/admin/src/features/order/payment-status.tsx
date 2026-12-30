import { cn } from "@/lib/utils"

import { PAYMENT_STATUS_TEXT } from "./order.const"
import type { OrderType } from "./order.types"

const LOOKS: Record<OrderType.PaymentStatus, { color: string; fill: "none" | "half" | "full" }> = {
  UNPAID: { color: "text-warning", fill: "none" },
  PARTIAL: { color: "text-info", fill: "half" },
  PAID: { color: "text-success", fill: "full" },
  REFUNDED: { color: "text-muted-foreground-strong", fill: "full" },
}

/** ไม่ใช้ป้าย เพราะป้ายสองอันติดกันถูกอ่านเป็นเรื่องเดียวกัน (D-O03) */
export function PaymentStatus({ status }: { status: OrderType.PaymentStatus }) {
  const { color, fill } = LOOKS[status]

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap",
        color,
      )}
    >
      <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" aria-hidden>
        <circle
          cx="8"
          cy="8"
          r="6.5"
          fill={fill === "full" ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.5"
        />
        {fill === "half" && <path d="M8 1.5a6.5 6.5 0 0 0 0 13z" fill="currentColor" />}
      </svg>
      {PAYMENT_STATUS_TEXT[status]}
    </span>
  )
}
