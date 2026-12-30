import { createColumnHelper } from "@tanstack/react-table"

import { NAME_COLUMN, NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { OrderCustomerName, OrderNumberLink } from "@/components/shared/order-cells"
import { formatThaiDateTime } from "@/lib/day"

import { CheckSlipButton, type OpenSlip } from "./check-slip-button"
import { PaymentAmount } from "./payment-amount"
import { PaymentStatusBadge } from "./payment-status-badge"
import { KIND_TEXT, METHOD_TEXT } from "./payment.const"
import type { PaymentType } from "./payment.types"

const columnHelper = createColumnHelper<DataTableFeatures, PaymentType.ListItem>()

export const paymentColumns = (onOpenSlip: OpenSlip) =>
  columnHelper.columns([
    columnHelper.accessor("createdAt", {
      header: "เวลาที่บันทึก",
      meta: { className: "tabular-nums" },
      cell: (info) => formatThaiDateTime(info.getValue()),
    }),
    columnHelper.accessor("order.number", {
      id: "orderNumber",
      header: "ออเดอร์",
      cell: ({ row }) => <OrderNumberLink order={row.original.order} />,
    }),
    columnHelper.accessor("order.customerName", {
      id: "customerName",
      header: "ลูกค้า",
      meta: { ...NAME_COLUMN, className: "w-full min-w-28" },
      cell: ({ row }) => <OrderCustomerName name={row.original.order.customerName} />,
    }),
    columnHelper.accessor("kind", {
      header: "ประเภท",
      cell: (info) => KIND_TEXT[info.getValue()],
    }),
    columnHelper.accessor("method", {
      header: "วิธี",
      cell: (info) => METHOD_TEXT[info.getValue()],
    }),
    columnHelper.accessor("amount", {
      header: "ยอด",
      meta: NUMBER_COLUMN,
      cell: ({ row }) => <PaymentAmount payment={row.original} />,
    }),
    columnHelper.accessor("status", {
      header: "สถานะ",
      cell: (info) => <PaymentStatusBadge status={info.getValue()} />,
    }),
    columnHelper.display({
      id: "check",
      header: () => <span className="sr-only">ตรวจสลิป</span>,
      cell: ({ row: { original } }) =>
        original.canCheck && <CheckSlipButton payment={original} onOpen={onOpenSlip} />,
    }),
  ])
