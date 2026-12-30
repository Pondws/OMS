import { createColumnHelper } from "@tanstack/react-table"

import { NAME_COLUMN, NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { OrderCustomerName, OrderNumberLink } from "@/components/shared/order-cells"
import { formatBaht } from "@/lib/format-money"

import { DueTime } from "./due-time"
import { FulfillmentLabel } from "./fulfillment-label"
import { OrderStatusBadge } from "./order-status-badge"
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

/** ออเดอร์ที่รับเกินมีสถานะเงินเป็นชำระแล้ว จึงต้องแสดงยอดที่ต้องคืนด้วย */
function PaymentCell({ order }: { order: OrderType.ListItem }) {
  return (
    <>
      <PaymentStatus status={order.paymentStatus} />
      {Number(order.amountToReturn) > 0 && (
        <div className="text-sm font-medium whitespace-nowrap text-warning tabular-nums">
          ต้องคืน {formatBaht(order.amountToReturn)}
        </div>
      )}
    </>
  )
}

const numberColumn = columnHelper.accessor("number", {
  header: "เลขที่",
  cell: ({ row }) => <OrderNumberLink order={row.original} />,
})

const customerColumn = columnHelper.accessor("customerName", {
  header: "ลูกค้า",
  meta: { ...NAME_COLUMN, className: "w-full min-w-28" },
  cell: (info) => <OrderCustomerName name={info.getValue()} />,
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
    cell: ({ row }) => <PaymentCell order={row.original} />,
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
