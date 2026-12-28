import { CircleCheck, CircleX, TriangleAlert } from "lucide-react"

import { StatusBadge } from "@/components/shared/status-badge"

import { InventoryType } from "./inventory.types"

export function StockStatusBadge({ status }: { status: InventoryType.StockStatus }) {
  if (status === "OUT_OF_STOCK") {
    return (
      <StatusBadge tone="error" icon={CircleX}>
        หมด
      </StatusBadge>
    )
  }

  if (status === "LOW_STOCK") {
    return (
      <StatusBadge tone="warning" icon={TriangleAlert}>
        ใกล้หมด
      </StatusBadge>
    )
  }

  return (
    <StatusBadge tone="success" icon={CircleCheck}>
      เพียงพอ
    </StatusBadge>
  )
}
