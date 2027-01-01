import type { ColumnDef } from "@tanstack/react-table"

import { NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { ActiveBadge } from "@/components/shared/status-badge"
import { Thumbnail } from "@/components/shared/thumbnail"

import { AvailableStock } from "./available-stock"
import { InventoryType } from "./inventory.types"
import { StockStatusBadge } from "./stock-status-badge"

export const inventoryColumns: ColumnDef<DataTableFeatures, InventoryType.Item>[] = [
  {
    id: "product",
    header: "สินค้า",
    cell: ({ row: { original: r } }) => (
      <div className="flex items-center gap-3">
        <Thumbnail url={r.product.coverUrl} size="sm" />
        <span className="font-medium">{r.product.name}</span>
      </div>
    ),
  },
  {
    id: "variant",
    header: "ตัวเลือก",
    cell: ({ row }) =>
      row.original.variantLabel || <span className="text-muted-foreground">–</span>,
  },
  {
    accessorKey: "sku",
    header: "รหัส SKU",
    cell: ({ row }) => <span className="font-mono text-xs">{row.original.sku}</span>,
  },
  {
    accessorKey: "stock",
    header: "สต็อก",
    meta: { ...NUMBER_COLUMN, cellClassName: "font-semibold" },
  },
  {
    accessorKey: "reserved",
    header: "จอง",
    cell: ({ row }) => row.original.reserved.toLocaleString(),
    meta: NUMBER_COLUMN,
  },
  {
    id: "available",
    header: "เหลือขาย",
    cell: ({ row: { original: r } }) => <AvailableStock stock={r.stock} reserved={r.reserved} />,
    meta: { ...NUMBER_COLUMN, cellClassName: "font-semibold" },
  },
  {
    accessorKey: "stockStatus",
    header: "สถานะสต็อก",
    cell: ({ row }) => <StockStatusBadge status={row.original.stockStatus} />,
  },
  {
    accessorKey: "status",
    header: "สถานะขาย",
    cell: ({ row }) => (
      <ActiveBadge status={row.original.status} activeText="เปิดขาย" inactiveText="ปิดขาย" />
    ),
  },
]
