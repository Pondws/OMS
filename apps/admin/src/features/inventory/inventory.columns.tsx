import Image from "next/image"
import type { ColumnDef } from "@tanstack/react-table"

import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { ActiveBadge } from "@/components/shared/status-badge"

import { InventoryType } from "./inventory.types"
import { StockStatusBadge } from "./stock-status-badge"

export const inventoryColumns: ColumnDef<DataTableFeatures, InventoryType.Item>[] = [
  {
    id: "product",
    header: "สินค้า",
    cell: ({ row: { original: r } }) => (
      <div className="flex items-center gap-3">
        {r.product.coverUrl ? (
          <Image
            src={r.product.coverUrl}
            alt=""
            width={36}
            height={36}
            // max-width: 100% ของ Tailwind ทำให้ตารางไม่นับความกว้างรูป ชื่อจึงล้นไปทับคอลัมน์ถัดไป
            className="size-9 max-w-none rounded-md object-cover"
          />
        ) : (
          <div className="size-9 rounded-md bg-muted" />
        )}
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
    header: () => <div className="text-right">สต็อก</div>,
    cell: ({ row: { original: r } }) => (
      <div className="flex items-center justify-end gap-2 font-semibold tabular-nums">
        {r.stockStatus !== "IN_STOCK" && <StockStatusBadge status={r.stockStatus} />}
        {r.stock}
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "สถานะขาย",
    cell: ({ row }) => (
      <ActiveBadge status={row.original.status} activeText="เปิดขาย" inactiveText="ปิดขาย" />
    ),
  },
]
