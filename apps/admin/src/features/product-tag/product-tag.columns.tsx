import { createColumnHelper } from "@tanstack/react-table"

import { DATE_COLUMN, NAME_COLUMN, NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { StatusBadge } from "@/components/shared/status-badge"
import { Helper } from "@/lib/helper-function"

import type { ProductTagType } from "./product-tag.types"

const columnHelper = createColumnHelper<DataTableFeatures, ProductTagType.ListItem>()

export const productTagColumns = columnHelper.columns([
  columnHelper.accessor("name", {
    header: "ชื่อแท็กสินค้า",
    meta: NAME_COLUMN,
    cell: (info) => <span title={info.getValue()}>{info.getValue()}</span>,
  }),
  columnHelper.accessor("productCount", {
    header: "จำนวนสินค้า",
    meta: NUMBER_COLUMN,
    cell: (info) => info.getValue().toLocaleString(),
  }),
  columnHelper.accessor("status", {
    header: "สถานะ",
    cell: (info) => <StatusBadge status={info.getValue()} />,
  }),
  columnHelper.accessor("createdAt", {
    header: "วันที่สร้าง",
    meta: DATE_COLUMN,
    cell: (info) => Helper.formatDate(info.getValue()),
  }),
])
