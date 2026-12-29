import Image from "next/image"
import { createColumnHelper } from "@tanstack/react-table"

import { DATE_COLUMN, NAME_COLUMN, NUMBER_COLUMN } from "@/components/shared/data-table-columns"
import type { DataTableFeatures } from "@/components/shared/data-table-features"
import { RowMenu } from "@/components/shared/row-menu"
import { ActiveBadge } from "@/components/shared/status-badge"
import type { RowActions } from "@/hooks/use-row-actions"
import { Helper } from "@/lib/helper-function"

import { SALE_STATUS_TEXT } from "./product.const"
import { formatPriceRange } from "./product.price"
import type { ProductType } from "./product.types"

const columnHelper = createColumnHelper<DataTableFeatures, ProductType.ListItem>()

export const productListColumns = (actions: RowActions) =>
  columnHelper.columns([
    columnHelper.accessor("name", {
      header: "สินค้า",
      meta: { ...NAME_COLUMN, className: "w-full min-w-44" },
      cell: ({ row: { original: product } }) => (
        <div className="flex items-center gap-3">
          {product.coverUrl ? (
            <Image
              src={product.coverUrl}
              alt=""
              width={40}
              height={40}
              // max-width: 100% ของ Tailwind ทำให้รูปหดตามช่องที่แคบ
              className="size-10 max-w-none shrink-0 rounded-md object-cover"
            />
          ) : (
            <div className="size-10 shrink-0 rounded-md border border-dashed" />
          )}
          <span className="truncate" title={product.name}>
            {product.name}
          </span>
        </div>
      ),
    }),
    columnHelper.accessor("category.name", {
      header: "หมวดหมู่",
      cell: (info) => (
        <div className="max-w-32 truncate xl:max-w-48" title={info.getValue()}>
          {info.getValue()}
        </div>
      ),
    }),
    columnHelper.accessor("skuCount", {
      header: "จำนวน SKU",
      meta: NUMBER_COLUMN,
      cell: (info) => info.getValue().toLocaleString(),
    }),
    columnHelper.accessor("minPrice", {
      header: "ราคา",
      meta: NUMBER_COLUMN,
      cell: ({ row: { original: product } }) =>
        formatPriceRange(product.minPrice, product.maxPrice),
    }),
    columnHelper.accessor("totalStock", {
      header: "สต็อก",
      meta: NUMBER_COLUMN,
      cell: (info) => info.getValue().toLocaleString(),
    }),
    columnHelper.accessor("status", {
      header: "สถานะขาย",
      cell: (info) => (
        <ActiveBadge
          status={info.getValue()}
          activeText={SALE_STATUS_TEXT.ACTIVE}
          inactiveText={SALE_STATUS_TEXT.INACTIVE}
        />
      ),
    }),
    columnHelper.accessor("updatedAt", {
      header: "แก้ไขล่าสุด",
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
          statusText={SALE_STATUS_TEXT}
          onEdit={() => actions.onEdit(item)}
          onToggleStatus={() => actions.onToggleStatus(item)}
          onDelete={(trigger) => actions.onDelete(item, trigger)}
        />
      ),
    }),
  ])
