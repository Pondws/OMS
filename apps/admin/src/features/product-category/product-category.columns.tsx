import { createColumnHelper } from "@tanstack/react-table"

import { DATE_COLUMN, NAME_COLUMN, NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { RowMenu } from "@/components/shared/row-menu"
import { StatusBadge } from "@/components/shared/status-badge"
import type { RowActions } from "@/hooks/use-row-actions"
import { Helper } from "@/lib/helper-function"

import type { ProductCategoryType } from "./product-category.types"

const columnHelper = createColumnHelper<DataTableFeatures, ProductCategoryType.ListItem>()

export const productCategoryColumns = (actions: RowActions) =>
  columnHelper.columns([
    columnHelper.accessor("name", {
      header: "ชื่อหมวดหมู่สินค้า",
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
    columnHelper.accessor("updatedAt", {
      header: "อัปเดตล่าสุด",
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
          onEdit={() => actions.onEdit(item)}
          onToggleStatus={() => actions.onToggleStatus(item)}
          onDelete={(trigger) => actions.onDelete(item, trigger)}
        />
      ),
    }),
  ])
