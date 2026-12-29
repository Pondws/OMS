import Image from "next/image"
import { createColumnHelper } from "@tanstack/react-table"

import { DATE_COLUMN, NAME_COLUMN, NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { RowMenu } from "@/components/shared/row-menu"
import { ActiveBadge } from "@/components/shared/status-badge"
import type { RowActions } from "@/hooks/use-row-actions"
import { Helper } from "@/lib/helper-function"

import type { ProductCategoryType } from "./product-category.types"

const columnHelper = createColumnHelper<DataTableFeatures, ProductCategoryType.ListItem>()

const Thumbnail = ({ image }: { image: ProductCategoryType.Image | null }) =>
  image ? (
    <Image
      src={image.url}
      alt=""
      width={40}
      height={40}
      // max-width: 100% ของ Tailwind ทำให้รูปหดตามช่องที่แคบ
      className="size-10 max-w-none shrink-0 rounded-md object-cover"
    />
  ) : (
    <div className="size-10 shrink-0 rounded-md border border-dashed" />
  )

export const productCategoryColumns = (actions: RowActions) =>
  columnHelper.columns([
    columnHelper.accessor("name", {
      header: "ชื่อหมวดหมู่สินค้า",
      // แบ่งพื้นที่กับคอลัมน์ slug เมื่อแสดงทั้งคู่ และเผื่อที่ให้ชื่อข้างรูปบนจอมือถือ
      meta: { ...NAME_COLUMN, className: "w-full min-w-40 lg:w-3/5" },
      cell: (info) => (
        <div className="flex items-center gap-3">
          <Thumbnail image={info.row.original.image} />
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
          onEdit={() => actions.onEdit(item)}
          onToggleStatus={() => actions.onToggleStatus(item)}
          onDelete={(trigger) => actions.onDelete(item, trigger)}
        />
      ),
    }),
  ])
