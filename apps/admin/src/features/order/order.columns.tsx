import Link from "next/link"
import { createColumnHelper } from "@tanstack/react-table"

import { NAME_COLUMN, NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { formatBaht } from "@/lib/format-money"

import { DueTime } from "./due-time"
import { FulfillmentLabel } from "./fulfillment-label"
import { OrderStatusBadge } from "./order-status-badge"
import { formatOrderNumber, ORDER } from "./order.const"
import type { OrderType } from "./order.types"
import { PaymentStatus } from "./payment-status"

const columnHelper = createColumnHelper<DataTableFeatures, OrderType.ListItem>()

function ItemsCell({ order }: { order: OrderType.ListItem }) {
  if (!order.firstItem) return "–"
  const { name, variantLabel } = order.firstItem
  const text = [name, variantLabel].filter(Boolean).join(" · ")
  const more = order.itemCount - 1

  return (
    <div className="flex max-w-52 gap-1.5">
      <span className="truncate" title={text}>
        {text}
      </span>
      {more > 0 && (
        <span className="shrink-0 text-muted-foreground" title={`และอีก ${more} รายการ`}>
          +{more}
        </span>
      )}
    </div>
  )
}

const numberColumn = columnHelper.accessor("number", {
  header: "เลขที่",
  cell: ({ row }) => (
    <Link
      href={ORDER.path.edit(row.original.id)}
      // แถวเปิดหน้าเดียวกันอยู่แล้ว ถ้าไม่หยุดจะเปิดซ้ำ
      onClick={(e) => e.stopPropagation()}
      className="rounded-sm font-medium text-link tabular-nums underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {formatOrderNumber(row.original.number)}
    </Link>
  ),
})

const customerColumn = columnHelper.accessor("customerName", {
  header: "ลูกค้า",
  meta: { ...NAME_COLUMN, className: "w-full min-w-28" },
  cell: (info) => {
    const name = info.getValue()
    if (!name) return <span className="text-muted-foreground">ไม่ระบุชื่อ</span>
    return <span title={name}>{name}</span>
  },
})

const detailColumns = [
  columnHelper.accessor("dueAt", {
    header: "วันรับ",
    cell: ({ row }) => <DueTime order={row.original} />,
  }),
  columnHelper.accessor("firstItem", {
    header: "รายการ",
    cell: ({ row }) => <ItemsCell order={row.original} />,
  }),
  columnHelper.accessor("total", {
    header: "ยอดรวม",
    meta: NUMBER_COLUMN,
    cell: (info) => formatBaht(info.getValue()),
  }),
  columnHelper.accessor("paymentStatus", {
    header: "สถานะเงิน",
    cell: (info) => <PaymentStatus status={info.getValue()} />,
  }),
  columnHelper.accessor("status", {
    header: "สถานะ",
    cell: (info) => <OrderStatusBadge status={info.getValue()} />,
  }),
  columnHelper.accessor("fulfillment", {
    header: "วิธีรับ",
    cell: (info) => <FulfillmentLabel fulfillment={info.getValue()} />,
  }),
] as const

export const orderColumns = columnHelper.columns([numberColumn, customerColumn, ...detailColumns])

/** ใช้ในหน้าลูกค้า ซึ่งทุกแถวเป็นคนเดียวกัน */
export const customerOrderColumns = columnHelper.columns([numberColumn, ...detailColumns])
