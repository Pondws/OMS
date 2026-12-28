"use client"

import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { DatePicker } from "@/components/shared/date-picker"
import { Button } from "@/components/ui/button"
import { useListQuery } from "@/hooks/use-list-query"
import type { PaginationType } from "@/types/pagination-type"

import { productCategoryColumns } from "./product-category.columns"
import { PRODUCT_CATEGORY } from "./product-category.const"
import { productCategoryQueries } from "./product-category.queries"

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

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header
        title={PRODUCT_CATEGORY.name}
        actionButton={
          <Button onClick={() => router.push(PRODUCT_CATEGORY.path.create)} size="lg">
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
        columns={productCategoryColumns}
        {...tableProps}
        onRowClick={(row) => router.push(PRODUCT_CATEGORY.path.edit(row.id))}
      />
    </div>
  )
}
