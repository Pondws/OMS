"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { Circle, Type } from "lucide-react"

import { DATE_COLUMN, NAME_COLUMN, NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { RowMenu } from "@/components/shared/row-menu"
import { ActiveBadge } from "@/components/shared/status-badge"
import type { RowActions } from "@/hooks/use-row-actions"
import { Helper } from "@/lib/helper-function"

import { DISPLAY_TYPE_LABEL } from "./variant-attribute.schema"
import { VariantAttributeType } from "./variant-attribute.types"

export function DisplayTypeBadge({ type }: { type: VariantAttributeType.DisplayType }) {
  const Icon = type === "CIRCLE" ? Circle : Type
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium">
      <Icon className="size-3" aria-hidden />
      {DISPLAY_TYPE_LABEL[type]}
    </span>
  )
}

const columnHelper = createColumnHelper<DataTableFeatures, VariantAttributeType.ListItem>()

export const variantAttributeColumns = (actions: RowActions) =>
  columnHelper.columns([
    columnHelper.accessor("name", {
      header: "ชื่อคุณลักษณะ",
      meta: NAME_COLUMN,
      cell: (info) => <span title={info.getValue()}>{info.getValue()}</span>,
    }),
    columnHelper.accessor("code", {
      header: "รหัส",
      cell: (info) => info.getValue() ?? "–",
    }),
    columnHelper.accessor("type", {
      header: "รูปแบบ",
      cell: (info) => <DisplayTypeBadge type={info.getValue()} />,
    }),
    columnHelper.accessor("optionCount", {
      header: "จำนวนค่า",
      meta: NUMBER_COLUMN,
      cell: (info) => info.getValue().toLocaleString(),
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
          canEdit={actions.canEdit}
          canDelete={actions.canDelete}
          onEdit={() => actions.onEdit(item)}
          onToggleStatus={() => actions.onToggleStatus(item)}
          onDelete={(trigger) => actions.onDelete(item, trigger)}
        />
      ),
    }),
  ])
