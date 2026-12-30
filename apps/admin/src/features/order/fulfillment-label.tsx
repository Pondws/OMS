import { Store, Truck } from "lucide-react"

import { FULFILLMENT_TEXT } from "./order.const"
import type { OrderType } from "./order.types"

export function FulfillmentLabel({ fulfillment }: { fulfillment: OrderType.Fulfillment }) {
  const Icon = fulfillment === "DELIVERY" ? Truck : Store
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      {FULFILLMENT_TEXT[fulfillment]}
    </span>
  )
}
