import { createColumnHelper } from "@tanstack/react-table"

import { DATE_COLUMN, NAME_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { ActiveBadge } from "@/components/shared/status-badge"
import { Helper } from "@/lib/helper-function"

import { StaffMenu } from "./staff-menu"
import { ROLE_TEXT } from "./staff.const"
import type { StaffType } from "./staff.types"

export type StaffActions = {
  getLockReason: (item: StaffType.ListItem) => string | undefined
  onChangeRole: (item: StaffType.ListItem, trigger: HTMLElement | null) => void
  onClose: (item: StaffType.ListItem, trigger: HTMLElement | null) => void
  onReopen: (item: StaffType.ListItem) => void
}

const columnHelper = createColumnHelper<DataTableFeatures, StaffType.ListItem>()

export const staffColumns = (actions: StaffActions) =>
  columnHelper.columns([
    columnHelper.accessor("name", {
      header: "ชื่อและอีเมล",
      meta: NAME_COLUMN,
      cell: ({ row: { original: item } }) => (
        <>
          <div className="truncate" title={item.name}>
            {item.name}
          </div>
          <div className="truncate text-xs font-normal text-muted-foreground" title={item.email}>
            {item.email}
          </div>
        </>
      ),
    }),
    columnHelper.accessor("role", {
      header: "ตำแหน่ง",
      cell: (info) => ROLE_TEXT[info.getValue()],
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
        <StaffMenu
          item={item}
          lockReason={actions.getLockReason(item)}
          onChangeRole={(trigger) => actions.onChangeRole(item, trigger)}
          onClose={(trigger) => actions.onClose(item, trigger)}
          onReopen={() => actions.onReopen(item)}
        />
      ),
    }),
  ])
