import type { ComponentProps } from "react"
import { Ban, CircleCheck, CircleX, Clock, type LucideIcon } from "lucide-react"

import { StatusBadge } from "@/components/shared/status-badge"

import { PAYMENT_STATUS_TEXT } from "./payment.const"
import type { PaymentType } from "./payment.types"

const LOOKS: Record<
  PaymentType.Status,
  { tone: ComponentProps<typeof StatusBadge>["tone"]; icon: LucideIcon }
> = {
  PENDING: { tone: "warning", icon: Clock },
  CONFIRMED: { tone: "success", icon: CircleCheck },
  REJECTED: { tone: "error", icon: CircleX },
  VOIDED: { tone: "neutral", icon: Ban },
}

export function PaymentStatusBadge({ status }: Pick<PaymentType.Payment, "status">) {
  return <StatusBadge {...LOOKS[status]}>{PAYMENT_STATUS_TEXT[status]}</StatusBadge>
}
