"use client"

import { Header } from "@/components/layout/header"
import { CreateButton } from "@/components/shared/create-button"
import { DeleteDialog } from "@/components/shared/delete-dialog"
import { FormSelect } from "@/components/shared/form-select"
import { ListFooter } from "@/components/shared/list-footer"
import { ListMessage } from "@/components/shared/list-message"
import { OldDataNotice } from "@/components/shared/old-data-notice"
import { SearchInput } from "@/components/shared/search-input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ignoreUnknownStatus,
  SALE_STATUS_FILTER,
  SALE_STATUS_TEXT,
} from "@/features/product/product.const"
import { useListQuery } from "@/hooks/use-list-query"
import { useRowActions } from "@/hooks/use-row-actions"
import { cn } from "@/lib/utils"

import { ProductSetCard } from "./product-set-card"
import { MAX_SEARCH_LENGTH, PRODUCT_SET } from "./product-set.const"
import {
  productSetQueries,
  useDeleteProductSet,
  useSetProductSetStatus,
} from "./product-set.queries"

const defaultValues = { page: 1, limit: 12, search: "", status: "" }
const LIMIT_OPTIONS = [12, 24, 48, 96]
const SKELETON_CARDS = 6
const GRID = "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"

export function ProductSetList() {
  const { values, setFilters, tableProps } = useListQuery({
    defaultValues,
    query: productSetQueries.list,
    keepPrevious: true,
    normalize: ignoreUnknownStatus,
  })
  const { data: sets, isLoading, isError, onRetry, total } = tableProps

  const { actions, dialogProps, containerRef } = useRowActions({
    config: PRODUCT_SET,
    rows: sets,
    canDetach: false,
    statusText: SALE_STATUS_TEXT,
    setStatus: useSetProductSetStatus(),
    remove: useDeleteProductSet(),
  })

  // มีข้อมูลแต่หน้านี้ว่าง คือกำลังถอยกลับไปหน้าที่ยังมีข้อมูล
  const showSkeleton = sets.length === 0 && (isLoading || total > 0)
  const showMessage = sets.length === 0 && !showSkeleton

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="flex h-full flex-col overflow-hidden p-4 outline-none"
    >
      <Header
        title={PRODUCT_SET.name}
        actionButton={<CreateButton config={PRODUCT_SET} />}
        filterBox={
          <div className="flex flex-wrap gap-2">
            <SearchInput
              className="w-72"
              label="ค้นหาชื่อเซ็ต"
              maxLength={MAX_SEARCH_LENGTH}
              value={values.search}
              onChange={(search) => setFilters({ search })}
            />
            <FormSelect
              className="w-40"
              ariaLabel="สถานะขาย"
              options={SALE_STATUS_FILTER}
              value={values.status}
              onChange={(status) => setFilters({ status: status ?? "" })}
            />
          </div>
        }
      />

      {tableProps.isOldData && !(isError && sets.length === 0) && (
        <div className="mb-3 shrink-0">
          <OldDataNotice
            description={
              tableProps.isPlaceholderData
                ? "รายการด้านล่างยังเป็นของหน้าหรือตัวกรองก่อนหน้า"
                : "รายการด้านล่างอาจไม่ใช่ล่าสุด"
            }
            isLoading={isLoading}
            onRetry={() => onRetry()}
          />
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-auto p-0.5" aria-busy={isLoading}>
        {sets.length > 0 && (
          <ul className={cn(GRID, isLoading && "opacity-60")}>
            {sets.map((set) => (
              <ProductSetCard key={set.id} set={set} actions={actions} />
            ))}
          </ul>
        )}
        {showSkeleton && (
          <div role="status" className={cn(GRID, "skeleton-delay")}>
            <span className="sr-only">กำลังโหลด</span>
            {Array.from({ length: SKELETON_CARDS }, (_, index) => (
              <Skeleton key={index} className="h-56" />
            ))}
          </div>
        )}
        {showMessage && (
          <div className="flex min-h-full items-center justify-center rounded-sm border">
            <ListMessage
              isError={isError}
              onRetry={onRetry}
              isFiltered={tableProps.isFiltered}
              onClearFilters={tableProps.onClearFilters}
              emptyTitle={`ยังไม่มี${PRODUCT_SET.name}`}
              emptyDescription="รวมสินค้าหลายอย่างขายในราคาเดียว เป็นของตายตัวทั้งหมด หรือให้ลูกค้าเลือกบางอย่างได้"
              emptyAction={<CreateButton config={PRODUCT_SET} inEmptyState />}
            />
          </div>
        )}
      </div>

      <ListFooter
        count={sets.length}
        page={tableProps.page}
        limit={tableProps.limit}
        total={total}
        totalPages={tableProps.totalPages}
        limitOptions={LIMIT_OPTIONS}
        perPageText="เซ็ตต่อหน้า"
        isLoading={isLoading}
        onPageChange={tableProps.onPageChange}
        onLimitChange={tableProps.onLimitChange}
      />

      {dialogProps && <DeleteDialog {...dialogProps} />}
    </div>
  )
}
