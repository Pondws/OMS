"use client"

import { useRouter } from "next/navigation"
import { useMemo } from "react"
import { Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { DatePicker } from "@/components/shared/date-picker"
import { Button } from "@/components/ui/button"
import { useListQuery } from "@/hooks/use-list-query"
import { useRowActions } from "@/hooks/use-row-actions"
import type { PaginationType } from "@/types/pagination-type"

import { DeleteCategoryDialog } from "./delete-category-dialog"
import { productCategoryColumns } from "./product-category.columns"
import { PRODUCT_CATEGORY } from "./product-category.const"
import {
  productCategoryQueries,
  useDeleteProductCategory,
  useSetProductCategoryStatus,
} from "./product-category.queries"
import { useMoveCategory } from "./use-move-category"

const defaultValues: Required<PaginationType> = {
  page: 1,
  limit: 10,
  dateType: "createdAt",
  startDate: "",
  endDate: "",
}

export function ProductCategoryTable() {
  const router = useRouter()
  const { values, setFilters, tableProps } = useListQuery({
    defaultValues,
    query: productCategoryQueries.list,
  })

  const remove = useDeleteProductCategory()
  const { actions, item, dialogProps, containerRef } = useRowActions({
    config: PRODUCT_CATEGORY,
    rows: tableProps.data,
    canDetach: false,
    setStatus: useSetProductCategoryStatus(),
    remove,
  })
  const onMove = useMoveCategory(containerRef)
  const columns = useMemo(() => productCategoryColumns(actions, onMove), [actions, onMove])

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="flex h-full flex-col overflow-hidden p-4 outline-none"
    >
      <Header
        title={PRODUCT_CATEGORY.name}
        actionButton={
          <Button onClick={() => router.push(PRODUCT_CATEGORY.path.create)}>
            <Plus />
            {PRODUCT_CATEGORY.text("create")}
          </Button>
        }
        filterBox={
          <DatePicker
            dateTypeValue={values.dateType}
            onDateTypeChange={(dateType) => {
              if (dateType === "createdAt" || dateType === "updatedAt") setFilters({ dateType })
            }}
            startDate={values.startDate}
            endDate={values.endDate}
            onDateRangeChange={({ startDate, endDate }) => setFilters({ startDate, endDate })}
          />
        }
      />

      <DataTable
        columns={columns}
        {...tableProps}
        getRowId={(row) => row.id}
        emptyTitle={`ยังไม่มี${PRODUCT_CATEGORY.name}`}
        emptyAction={
          <Button variant="outline" onClick={() => router.push(PRODUCT_CATEGORY.path.create)}>
            <Plus />
            {PRODUCT_CATEGORY.text("create")}
          </Button>
        }
        onRowClick={(row) => router.push(PRODUCT_CATEGORY.path.edit(row.id))}
      />

      {item && dialogProps && (
        <DeleteCategoryDialog
          item={{ ...item, productCount: item.productCount ?? 0 }}
          dialogProps={dialogProps}
          remove={remove}
        />
      )}
    </div>
  )
}
