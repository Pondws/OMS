"use client"

import { useRouter } from "next/navigation"
import { memo } from "react"
import { Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { DatePicker } from "@/components/shared/date-picker"
import { Button } from "@/components/ui/button"
import { useListQuery } from "@/hooks/use-list-query"
import type { PaginationType } from "@/types/pagination-type"

import { productCategoryApi } from "./product-category.api"
import { PRODUCT_CATEGORY } from "./product-category.const"

const defaultValues: Required<PaginationType> = {
  page: 1,
  limit: 10,
  dateType: "createdAt",
  startDate: "",
  endDate: "",
}

function ProductCategoryTableComp() {
  const router = useRouter()
  const { values, setFilters, tableProps } = useListQuery({
    defaultValues,
    queryKey: PRODUCT_CATEGORY.queryKey.list,
    queryFn: productCategoryApi.getAll,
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
        columns={PRODUCT_CATEGORY.columns}
        {...tableProps}
        onRowClick={(row) => router.push(PRODUCT_CATEGORY.path.edit(row.id))}
      />
    </div>
  )
}

export const ProductCategoryTable = memo(ProductCategoryTableComp)
