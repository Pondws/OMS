import { formatBaht } from "@/lib/format-money"
import { cn } from "@/lib/utils"

import type { PaymentType } from "./payment.types"

type Props = {
  payment: Pick<PaymentType.Payment, "kind" | "status" | "amount">
  className?: string
}

/** ยอดที่ไม่นับเป็นสีจาง และขีดฆ่าเมื่อไม่มีทางถูกนับแล้ว */
export function PaymentAmount({ payment: { kind, status, amount }, className }: Props) {
  return (
    <span
      className={cn(
        "font-semibold tabular-nums",
        status !== "CONFIRMED" && "text-muted-foreground-strong",
        (status === "REJECTED" || status === "VOIDED") && "line-through",
        className,
      )}
    >
      {kind === "REFUND" && "−"}
      {formatBaht(amount)}
    </span>
  )
}
