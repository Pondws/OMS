import type { ComponentProps } from "react"
import {
  Ban,
  ChefHat,
  CircleCheck,
  Clock,
  PackageCheck,
  ThumbsUp,
  type LucideIcon,
} from "lucide-react"

import { StatusBadge } from "@/components/shared/status-badge"

import { ORDER_STATUS_TEXT } from "./order.const"
import type { OrderType } from "./order.types"

const LOOKS: Record<
  OrderType.Status,
  { tone: ComponentProps<typeof StatusBadge>["tone"]; icon: LucideIcon }
> = {
  PENDING: { tone: "warning", icon: Clock },
  CONFIRMED: { tone: "info", icon: ThumbsUp },
  IN_PRODUCTION: { tone: "info", icon: ChefHat },
  READY: { tone: "success", icon: PackageCheck },
  COMPLETED: { tone: "success", icon: CircleCheck },
  CANCELLED: { tone: "neutral", icon: Ban },
}

export function OrderStatusBadge({ status }: { status: OrderType.Status }) {
  return <StatusBadge {...LOOKS[status]}>{ORDER_STATUS_TEXT[status]}</StatusBadge>
}
