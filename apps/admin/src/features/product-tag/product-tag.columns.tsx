import { createColumnHelper } from "@tanstack/react-table"

import { DATE_COLUMN, NAME_COLUMN, NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { RowMenu } from "@/components/shared/row-menu"
import { ActiveBadge } from "@/components/shared/status-badge"
import { TagBadge } from "@/components/shared/tag-badge"
import type { RowActions } from "@/hooks/use-row-actions"
import { Helper } from "@/lib/helper-function"

import type { ProductTagType } from "./product-tag.types"

const columnHelper = createColumnHelper<DataTableFeatures, ProductTagType.ListItem>()

export const productTagColumns = (actions: RowActions) =>
  columnHelper.columns([
    columnHelper.accessor("name", {
      header: "ชื่อแท็กสินค้า",
      // แบ่งพื้นที่กับคอลัมน์คำอธิบายเมื่อแสดงทั้งคู่
      meta: { ...NAME_COLUMN, className: "w-full lg:w-2/5" },
      cell: (info) => (
        <span title={info.getValue()}>
          <TagBadge color={info.row.original.color}>{info.getValue()}</TagBadge>
        </span>
      ),
    }),
    columnHelper.accessor("description", {
      header: "คำอธิบาย",
      meta: { className: "w-3/5 max-lg:hidden", cellClassName: "max-w-0 truncate" },
      cell: (info) => <span title={info.getValue() ?? undefined}>{info.getValue() || "–"}</span>,
    }),
    columnHelper.accessor("productCount", {
      header: "จำนวนสินค้า",
      meta: NUMBER_COLUMN,
      cell: (info) => info.getValue().toLocaleString(),
    }),
    columnHelper.accessor("status", {
      header: "สถานะ",
      cell: (info) => <ActiveBadge status={info.getValue()} />,
    }),
    columnHelper.accessor("createdAt", {
      header: "วันที่สร้าง",
      meta: DATE_COLUMN,
      cell: (info) => Helper.formatDate(info.getValue()),
    }),
    columnHelper.display({
      id: "menu",
      header: () => <span className="sr-only">เมนู</span>,
      cell: ({ row: { original: item } }) => (
        <RowMenu
          name={item.name}
          status={item.status}
          canEdit={actions.canEdit}
          canDelete={actions.canDelete}
          onEdit={() => actions.onEdit(item)}
          onToggleStatus={() => actions.onToggleStatus(item)}
          onDelete={(trigger) => actions.onDelete(item, trigger)}
        />
      ),
    }),
  ])
