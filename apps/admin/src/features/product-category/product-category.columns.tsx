import { createColumnHelper } from "@tanstack/react-table"

import { DATE_COLUMN, NAME_COLUMN, NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { RowMenu } from "@/components/shared/row-menu"
import { ActiveBadge } from "@/components/shared/status-badge"
import { Thumbnail } from "@/components/shared/thumbnail"
import type { RowActions } from "@/hooks/use-row-actions"
import { Helper } from "@/lib/helper-function"
import { cn } from "@/lib/utils"
import type { MoveDirection } from "@/types/move-direction-type"

import type { ProductCategoryType } from "./product-category.types"

const columnHelper = createColumnHelper<DataTableFeatures, ProductCategoryType.ListItem>()

const MOVE_DISABLED_TEXT = "ย้ายได้เมื่อตารางเรียงตามค่าเริ่มต้น กดหัวคอลัมน์ที่เรียงอยู่ซ้ำจนเลิกเรียง"

export const menuTriggerId = (id: string) => `product-category-menu-${id}`

export const productCategoryColumns = (
  actions: RowActions,
  onMove: (item: ProductCategoryType.ListItem, direction: MoveDirection) => void,
  isSorted: boolean,
) =>
  columnHelper.columns([
    columnHelper.accessor("name", {
      header: "ชื่อหมวดหมู่สินค้า",
      // แบ่งพื้นที่กับคอลัมน์ slug เมื่อแสดงทั้งคู่ และเผื่อที่ให้ชื่อข้างรูปบนจอมือถือ
      meta: { ...NAME_COLUMN, className: "w-full min-w-44 lg:w-3/5" },
      cell: (info) => (
        <div
          className={cn(
            "flex items-center gap-3",
            // เรียงด้วยคอลัมน์แล้วหมวดย่อยไม่ได้อยู่ใต้หมวดหลัก
            !isSorted && info.row.original.parent && "pl-6",
          )}
        >
          <Thumbnail url={info.row.original.image?.url} />
          <span className="truncate" title={info.getValue()}>
            {info.getValue()}
          </span>
        </div>
      ),
    }),
    columnHelper.accessor("slug", {
      header: "Slug",
      meta: { className: "w-2/5 max-lg:hidden", cellClassName: "max-w-0 truncate" },
      cell: (info) => <span title={info.getValue() ?? undefined}>{info.getValue() ?? "–"}</span>,
    }),
    columnHelper.accessor((category) => category.parent?.name ?? "หมวดหลัก", {
      id: "parent",
      header: "อยู่ใน",
      cell: (info) => (
        <div
          className={cn(
            "max-w-32 truncate xl:max-w-48",
            !info.row.original.parent && "text-muted-foreground",
          )}
          title={info.getValue()}
        >
          {info.getValue()}
        </div>
      ),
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
          triggerId={menuTriggerId(item.id)}
          move={{
            isFirst: item.isFirst,
            isLast: item.isLast,
            disabledReason: isSorted ? MOVE_DISABLED_TEXT : undefined,
            onMove: (direction) => onMove(item, direction),
          }}
          onEdit={() => actions.onEdit(item)}
          onToggleStatus={() => actions.onToggleStatus(item)}
          onDelete={(trigger) => actions.onDelete(item, trigger)}
        />
      ),
    }),
  ])
