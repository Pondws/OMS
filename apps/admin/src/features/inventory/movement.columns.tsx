import Link from "next/link"
import { createColumnHelper } from "@tanstack/react-table"
import { Trash2 } from "lucide-react"

import { NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { StatusBadge } from "@/components/shared/status-badge"
import { formatThaiDateTime } from "@/lib/day"
import { MODULE_PAGES } from "@/lib/module-pages"
import { formatOrderNumber, getOrderPath } from "@/lib/order-ref"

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
    id: "product",
    header: "สินค้า",
    meta: { cellClassName: "min-w-36 whitespace-normal wrap-anywhere font-medium" },
  }),
  columnHelper.accessor("variantLabel", {
    header: "ตัวเลือก",
    cell: (info) => info.getValue() || emptyCell,
  }),
  columnHelper.accessor("sku.code", {
    id: "sku",
    header: "รหัส SKU",
    meta: { cellClassName: "min-w-28 whitespace-normal wrap-anywhere" },
    cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span>,
  }),
  columnHelper.accessor("sku.isDeleted", {
    id: "skuStatus",
    header: "สถานะ SKU",
    cell: (info) => (info.getValue() ? <DeletedBadge /> : emptyCell),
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
    meta: { cellClassName: "min-w-24 whitespace-pre-line wrap-anywhere" },
    cell: ({ row: { original }, getValue }) =>
      // หมายเหตุที่ระบบเขียนมีแค่เลขออเดอร์ จึงแสดงเป็นลิงก์แทน
      original.order ? (
        <Link
          href={getOrderPath(original.order.id)}
          className="rounded-sm text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {MODULE_PAGES.order.name} {formatOrderNumber(original.order.number)}
        </Link>
      ) : (
        getValue() || emptyCell
      ),
  }),
  columnHelper.accessor("createdBy", {
    header: "ผู้ทำ",
    meta: { cellClassName: "min-w-16 max-w-32 whitespace-normal wrap-anywhere" },
    cell: (info) => info.getValue()?.name ?? emptyCell,
  }),
])
