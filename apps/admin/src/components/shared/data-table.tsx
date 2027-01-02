"use client"

import type { ReactNode } from "react"
import { useTable, type ColumnDef, type RowData } from "@tanstack/react-table"

import { Skeleton } from "@/components/ui/skeleton"
import {
  TableBase,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getNextSort, type Sort } from "@/lib/list-sort"
import { cn } from "@/lib/utils"

import { features, type DataTableFeatures } from "./data-table-features"
import { ListFooter } from "./list-footer"
import { ListMessage } from "./list-message"
import { OldDataNotice } from "./old-data-notice"
import { SortButton } from "./sort-button"

export type DataTableSort = {
  /** id ของคอลัมน์ที่กดหัวเพื่อเรียงได้ ใช้เป็น `sortBy` ของ API */
  keys: readonly string[]
  /** ตัวแรกมีผลก่อน ว่าง = ลำดับเริ่มต้น */
  value: Sort[]
  onChange: (sort: Sort[]) => void
}

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const

const MAX_SKELETON_ROWS = 10

export interface DataTableProps<TData extends RowData> {
  columns: ColumnDef<DataTableFeatures, TData>[]
  data: TData[]

  page: number
  limit: number
  total: number
  totalPages: number

  onPageChange: (page: number, limit: number) => void
  onLimitChange: (limit: number) => void
  onRowClick?: (row: TData) => void
  /** API เป็นคนเรียง ตารางแสดงแถวตามลำดับที่ได้มา */
  sort?: DataTableSort
  /** ใส่เมื่อแถวสลับที่ได้ เพื่อให้เมนูที่เปิดอยู่ตามแถวไป ไม่ใช่ค้างที่ตำแหน่งเดิม */
  getRowId?: (row: TData) => string

  limitOptions?: number[]
  isLoading?: boolean
  isError?: boolean
  onRetry?: () => void
  /** มีข้อมูลแสดงอยู่ แต่โหลดใหม่ไม่ได้ */
  isOldData?: boolean
  /** แถวยังเป็นของหน้าหรือตัวกรองก่อนหน้า */
  isPlaceholderData?: boolean
  /** มีตัวกรองที่อาจซ่อนรายการอยู่ */
  isFiltered?: boolean
  onClearFilters?: () => void
  /** ทางออกอื่นเมื่อกรองแล้วไม่พบ เช่น เพิ่มจากคำที่ค้น */
  noMatchAction?: ReactNode
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onLimitChange,
  limitOptions,
  isLoading = false,
  isError = false,
  onRetry,
  isOldData = false,
  isPlaceholderData = false,
  isFiltered = false,
  onClearFilters,
  noMatchAction,
  emptyTitle,
  emptyDescription,
  emptyAction,
  onRowClick,
  sort,
  getRowId,
}: DataTableProps<TData>) {
  const table = useTable({ features, data, columns, getRowId, manualSorting: true })

  const rows = table.getRowModel().rows
  const columnCount = table.getVisibleLeafColumns().length || columns.length

  // มีข้อมูลแต่หน้านี้ว่าง คือกำลังถอยกลับไปหน้าที่ยังมีข้อมูล
  const showSkeleton = rows.length === 0 && (isLoading || total > 0)

  const showMessage = rows.length === 0 && !showSkeleton

  // ไม่มีแถวและโหลดไม่สำเร็จ ตารางแสดง error พร้อมปุ่มลองใหม่อยู่แล้ว
  const showOldDataNotice = isOldData && !(isError && rows.length === 0)

  return (
    <div className="flex h-full min-h-0 flex-col">
      {showOldDataNotice && (
        <div className="mb-3 shrink-0">
          <OldDataNotice
            description={
              isPlaceholderData
                ? "รายการด้านล่างยังเป็นของหน้า ตัวกรอง หรือการเรียงก่อนหน้า"
                : "รายการด้านล่างอาจไม่ใช่ล่าสุด"
            }
            isLoading={isLoading}
            onRetry={() => onRetry?.()}
          />
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col overflow-auto rounded-sm border *:data-[slot=table-container]:shrink-0">
        <TableBase aria-busy={isLoading}>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const { id, columnDef } = header.column
                  const isSortable = sort?.keys.includes(id)
                  const levels = sort?.value ?? []
                  const level = levels.findIndex(({ sortBy }) => sortBy === id)
                  const direction = levels[level]?.sortDir
                  const label = header.isPlaceholder ? null : <table.FlexRender header={header} />

                  return (
                    <TableHead
                      key={header.id}
                      className={columnDef.meta?.className}
                      // ARIA แนะนำให้ใส่ครั้งละหัวเดียว คอลัมน์อื่นบอกลำดับและทิศในปุ่ม
                      aria-sort={level === 0 && direction ? ARIA_SORT[direction] : undefined}
                    >
                      {isSortable ? (
                        <SortButton
                          direction={direction}
                          position={direction && levels.length > 1 ? level + 1 : undefined}
                          onSort={(isAdding) => sort?.onChange(getNextSort(levels, id, isAdding))}
                        >
                          {label}
                        </SortButton>
                      ) : (
                        label
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {rows.length > 0
              ? rows.map((row) => (
                  <TableRow
                    key={row.id}
                    tabIndex={onRowClick ? 0 : undefined}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => {
                            if (e.target !== e.currentTarget) return
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault()
                              onRowClick(row.original)
                            }
                          }
                        : undefined
                    }
                    className={cn(
                      isLoading && "opacity-60",
                      onRowClick &&
                        "cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          cell.column.columnDef.meta?.className,
                          cell.column.columnDef.meta?.cellClassName,
                        )}
                      >
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : showSkeleton
                ? Array.from({ length: Math.min(limit, MAX_SKELETON_ROWS) }, (_, index) => (
                    <TableRow key={index} className="skeleton-delay hover:bg-transparent">
                      {Array.from({ length: columnCount }, (_, cell) => (
                        <TableCell key={cell} className="h-11">
                          {index === 0 && cell === 0 && (
                            <span role="status" className="sr-only">
                              กำลังโหลด
                            </span>
                          )}
                          <Skeleton className="h-4 w-full min-w-6" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : null}
          </TableBody>
        </TableBase>

        {/* อยู่นอกตาราง เพื่อให้อยู่กลางพื้นที่ที่เห็นแม้ตารางกว้างกว่าจอ */}
        {showMessage && (
          <div className="flex flex-1 items-center justify-center">
            <ListMessage
              isError={isError}
              onRetry={onRetry}
              isFiltered={isFiltered}
              onClearFilters={onClearFilters}
              noMatchAction={noMatchAction}
              emptyTitle={emptyTitle}
              emptyDescription={emptyDescription}
              emptyAction={emptyAction}
            />
          </div>
        )}
      </div>

      <ListFooter
        count={rows.length}
        page={page}
        limit={limit}
        total={total}
        totalPages={totalPages}
        limitOptions={limitOptions}
        isLoading={isLoading}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    </div>
  )
}
