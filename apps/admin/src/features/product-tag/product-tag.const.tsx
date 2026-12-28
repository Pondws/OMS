import { ALERT_TEXT } from "@/lib/options"
import { AlertTextType } from "@/types/alert-text-type"
import { createColumnHelper } from "@tanstack/react-table"
import { format } from "date-fns"
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuSeparator,
//   DropdownMenuTrigger,
//   Button
// } from "@/components/ui"
// import { EllipsisVertical, SquarePen, Trash } from "lucide-react"
import type { DataTableFeatures } from "@/components/shared/data-table-features"

const defaultName = "แท็กสินค้า"
const defaultPath = "product-tag"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const columnHelper = createColumnHelper<DataTableFeatures, any>()

export const PRODUCT_TAG = {
  name: defaultName,
  text: (action: AlertTextType.ActionProps, status?: AlertTextType.StatusProps) =>
    status
      ? `${ALERT_TEXT.action[action]}${defaultName}${ALERT_TEXT.status[status]}`
      : `${ALERT_TEXT.action[action]}${defaultName}`,
  path: (action?: AlertTextType.PathProps) =>
    action ? `/${defaultPath}/${action}` : `/${defaultPath}`,
  columns: columnHelper.columns([
    columnHelper.accessor("name", {
      header: "ชื่อแท็กสินค้า",
    }),
    columnHelper.accessor("createdAt", {
      header: "วันที่สร้าง",
      cell: (info) => {
        const { createdAt } = info.row.original
        return createdAt ? format(createdAt, "dd/MM/yyyy") : "-"
      },
      maxSize: 20,
    }),
    columnHelper.accessor("updatedAt", {
      header: "วันที่อัปเดต",
      cell: (info) => {
        const { updatedAt } = info.row.original
        return updatedAt ? format(updatedAt, "dd/MM/yyyy") : "-"
      },
    }),
  ]),
  // columnHelper.accessor("updatedAt", {
  //   header: "วันที่แก้ไข",
  //   cell: info => {
  //     const { updatedAt } = info.row.original
  //     return updatedAt ? format(updatedAt, 'dd/MM/yyyy') : '-'
  //   },
  //   meta: {
  //     width: 120
  //   }
  // }),

  // columns: (
  //   action: {
  //     onDelete?: (id: string) => void
  //     onEdit?: (id: string) => void
  //   }) => [
  //     columnHelper.accessor("createdAt", {
  //       header: "วันที่สร้าง",
  //       cell: info => {
  //         const { createdAt } = info.row.original
  //         return createdAt ? format(createdAt, 'dd/MM/yyyy') : '-'
  //       },
  //       meta: {
  //         width: 120
  //       }
  //     }),
  //     columnHelper.accessor("updatedAt", {
  //       header: "วันที่แก้ไข",
  //       cell: info => {
  //         const { updatedAt } = info.row.original
  //         return updatedAt ? format(updatedAt, 'dd/MM/yyyy') : '-'
  //       },
  //       meta: {
  //         width: 120
  //       }
  //     }),
  //     columnHelper.accessor("name", {
  //       header: "ชื่อแท็กสินค้า",
  //       meta: {
  //         width: 'auto'
  //       }
  //     }),
  //     columnHelper.display({
  //       id: 'action',
  //       cell: ({ row }) => (
  //         <DropdownMenu>
  //           <DropdownMenuTrigger asChild>
  //             <Button variant="ghost" className="h-9 w-9 p-0">
  //               <span className="sr-only">Open menu</span>
  //               <EllipsisVertical />
  //             </Button>
  //           </DropdownMenuTrigger>
  //           <DropdownMenuContent align="end">
  //             <DropdownMenuItem
  //               onClick={() => action.onEdit?.(row.original.id)}
  //             >
  //               <SquarePen />
  //               Edit
  //             </DropdownMenuItem>
  //             <DropdownMenuSeparator />
  //             <DropdownMenuItem
  //               onClick={() => action.onDelete?.(row.original.id)}
  //             >
  //               <Trash />
  //               Delete
  //             </DropdownMenuItem>
  //           </DropdownMenuContent>
  //         </DropdownMenu>
  //       ),
  //       meta: {
  //         width: 50
  //       }
  //     })
  //   ] as ColumnDef<ProductTagType.GetProductTag>[]
}
