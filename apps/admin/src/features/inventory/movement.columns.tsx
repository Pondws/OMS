import { createColumnHelper } from "@tanstack/react-table"
import { Trash2 } from "lucide-react"

import { NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { StatusBadge } from "@/components/shared/status-badge"
import { formatThaiDateTime } from "@/lib/day"

import { MOVEMENT_REASON_TEXT } from "./inventory.const"
import { InventoryType } from "./inventory.types"
import { MovementDelta } from "./movement-delta"

const columnHelper = createColumnHelper<DataTableFeatures, InventoryType.MovementRow>()

export function DeletedBadge() {
  return (
    <StatusBadge tone="neutral" icon={Trash2}>
      ลบแล้ว
    </StatusBadge>
  )
}

const emptyCell = <span className="text-muted-foreground">–</span>

export const movementColumns = columnHelper.columns([
  columnHelper.accessor("createdAt", {
    header: "เวลา",
    meta: { className: "tabular-nums" },
    cell: (info) => formatThaiDateTime(info.getValue()),
  }),
  columnHelper.accessor("product.name", {
    header: "สินค้า",
    meta: { cellClassName: "min-w-44 whitespace-normal wrap-anywhere" },
    cell: ({ row: { original: movement } }) => (
      <>
        <div className="font-medium">{movement.product.name}</div>
        {movement.variantLabel && (
          <div className="text-xs text-muted-foreground">{movement.variantLabel}</div>
        )}
      </>
    ),
  }),
  columnHelper.accessor("sku.code", {
    header: "รหัส SKU",
    meta: { cellClassName: "min-w-32 whitespace-normal wrap-anywhere" },
    cell: ({ row: { original: movement } }) => (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-mono text-xs">{movement.sku.code}</span>
        {movement.sku.isDeleted && <DeletedBadge />}
      </div>
    ),
  }),
  columnHelper.accessor("reason", {
    header: "ประเภท",
    cell: (info) => MOVEMENT_REASON_TEXT[info.getValue()],
  }),
  columnHelper.accessor("delta", {
    header: "เปลี่ยน",
    meta: NUMBER_COLUMN,
    cell: (info) => <MovementDelta delta={info.getValue()} />,
  }),
  columnHelper.accessor("stockAfter", {
    header: "คงเหลือ",
    meta: NUMBER_COLUMN,
  }),
  columnHelper.accessor("note", {
    header: "หมายเหตุ",
    // แสดงเต็มข้อความ เพราะหน้านี้ไม่มีที่อื่นให้อ่านต่อ
    meta: { cellClassName: "min-w-40 whitespace-pre-line wrap-anywhere" },
    cell: (info) => info.getValue() || emptyCell,
  }),
  columnHelper.accessor("createdBy", {
    header: "ผู้ทำ",
    meta: { cellClassName: "max-w-32 whitespace-normal wrap-anywhere" },
    cell: (info) => info.getValue()?.name ?? emptyCell,
  }),
])
