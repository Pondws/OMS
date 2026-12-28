"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { Circle, Type } from "lucide-react"

import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { Helper } from "@/lib/helper-function"

import { DISPLAY_TYPE_LABEL } from "./variant-attribute.schema"
import { VariantAttributeType } from "./variant-attribute.types"

type Row = VariantAttributeType.VariantAttribute

export function DisplayTypeBadge({ type }: { type: VariantAttributeType.DisplayType }) {
  const Icon = type === "CIRCLE" ? Circle : Type
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium">
      <Icon className="size-3" aria-hidden />
      {DISPLAY_TYPE_LABEL[type]}
    </span>
  )
}

function StatusBadge({ status }: { status: Row["status"] }) {
  return status === "ACTIVE" ? (
    <span className="rounded-md border border-green-200 bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
      เปิดใช้งาน
    </span>
  ) : (
    <span className="rounded-md border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
      ปิดใช้งาน
    </span>
  )
}

const columnHelper = createColumnHelper<DataTableFeatures, Row>()

export const variantAttributeColumns = columnHelper.columns([
  columnHelper.accessor("name", {
    header: "ชื่อตัวเลือกสินค้า",
    cell: (info) => <span className="font-medium">{info.getValue()}</span>,
  }),
  columnHelper.accessor("type", {
    header: "รูปแบบ",
    cell: (info) => <DisplayTypeBadge type={info.getValue()} />,
  }),
  columnHelper.accessor("status", {
    header: "สถานะ",
    cell: (info) => <StatusBadge status={info.getValue()} />,
  }),
  columnHelper.accessor("createdAt", {
    header: "วันที่สร้าง",
    cell: (info) => Helper.formatDate(info.getValue()),
  }),
  columnHelper.accessor("updatedAt", {
    header: "วันที่อัปเดต",
    cell: (info) => Helper.formatDate(info.getValue()),
  }),
])
