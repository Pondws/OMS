import { createColumnHelper } from "@tanstack/react-table"

import { NAME_COLUMN, NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { formatThaiDay } from "@/lib/day"
import { formatBaht } from "@/lib/format-money"

import { formatPhone } from "./customer.phone"
import type { CustomerType } from "./customer.types"

const columnHelper = createColumnHelper<DataTableFeatures, CustomerType.ListItem>()

export const customerColumns = columnHelper.columns([
  columnHelper.accessor("name", {
    header: "ชื่อ",
    meta: NAME_COLUMN,
    cell: (info) => <span title={info.getValue()}>{info.getValue()}</span>,
  }),
  columnHelper.accessor("phone", {
    header: "เบอร์โทร",
    meta: { cellClassName: "tabular-nums" },
    cell: (info) => formatPhone(info.getValue()),
  }),
  columnHelper.accessor("email", {
    header: "อีเมล",
    cell: (info) => (
      <div className="max-w-56 truncate" title={info.getValue() ?? undefined}>
        {info.getValue() ?? "–"}
      </div>
    ),
  }),
  columnHelper.accessor("orderCount", {
    header: "ออเดอร์",
    meta: NUMBER_COLUMN,
    cell: (info) => info.getValue().toLocaleString(),
  }),
  columnHelper.accessor("totalSpent", {
    header: "ยอดซื้อ",
    meta: NUMBER_COLUMN,
    cell: (info) => formatBaht(info.getValue()),
  }),
  columnHelper.accessor("lastOrderedAt", {
    header: "สั่งล่าสุด",
    cell: (info) => {
      const value = info.getValue()
      return value ? formatThaiDay(value) : "–"
    },
  }),
])
