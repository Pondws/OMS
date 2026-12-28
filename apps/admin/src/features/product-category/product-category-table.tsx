"use client"

import { memo } from "react"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/layout/header"
import { DatePicker } from "@/components/shared/date-picker"
import { DataTable } from "@/components/shared/data-table"
import { useQuery } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { productCategoryApi } from "./product-category.api"
import { PRODUCT_CATEGORY } from "./product-category.const"
import { useTableQuery } from "@/hooks/use-table-query"
import { Plus } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { Helper } from "@/lib/helper-function"
import omitBy from "lodash/omitBy"

const defaultValues = {
  name: "",
  status: "",
  page: 1,
  limit: 10,
  dateType: "createdAt",
  startDate: "",
  endDate: "",
}

function ProductCategoryTableComp() {
  const router = useRouter()
  const { queryValues, updateQuery } = useTableQuery()

  const { control, setValue } = useForm({
    defaultValues: {
      ...defaultValues,
      ...queryValues,
    },
  })

  const value = useWatch({
    control,
  })

  const apiValue = omitBy(value, Helper.omitEmptyField)

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["product-category", apiValue],

    queryFn: () => productCategoryApi.getAll(apiValue),
  })

  const rows = data?.data ?? []
  const total = data?.meta?.total ?? 0
  const totalPages = data?.meta?.totalPages ?? 0

  const handlePageChange = (page: number, limit: number) => {
    setValue("page", page)
    setValue("limit", limit)

    updateQuery({
      page,
      limit,
    })
  }

  const handleLimitChange = (limit: number) => {
    setValue("page", 1)
    setValue("limit", limit)

    updateQuery({
      page: 1,
      limit,
    })
  }

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header
        title={PRODUCT_CATEGORY.name}
        actionButton={
          <Button onClick={() => router.push(PRODUCT_CATEGORY.path("create"))} size="lg">
            <Plus />
            {PRODUCT_CATEGORY.text("create")}
          </Button>
        }
        filterBox={
          <>
            <DatePicker
              dateTypeValue={value.dateType}
              onDateTypeChange={(dateType) => {
                setValue("dateType", dateType)
                setValue("page", 1)

                updateQuery({
                  dateType,
                  page: 1,
                })
              }}
              startDate={value.startDate}
              endDate={value.endDate}
              onDateRangeChange={(range) => {
                setValue("startDate", range.startDate)
                setValue("endDate", range.endDate)
                setValue("page", 1)

                updateQuery({
                  startDate: range.startDate,
                  endDate: range.endDate,
                  page: 1,
                })
              }}
            />

            {/* <Input
              placeholder="ชื่อ"
              {...register("name")}
            />

            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <FormSelect
                  placeholder="สถานะ"
                  options={STATUS}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            /> */}
          </>
        }
      />

      {/* <div className="min-h-0 flex-1"> */}
      <DataTable
        columns={PRODUCT_CATEGORY.columns}
        data={rows}
        isLoading={isFetching}
        isError={isError}
        onRetry={refetch}
        page={value?.page ?? defaultValues.page}
        limit={value?.limit ?? defaultValues.limit}
        total={total}
        totalPages={totalPages}
        onPageChange={handlePageChange}
        onLimitChange={handleLimitChange}
      />
      {/* </div> */}
    </div>
  )
}

export const ProductCategoryTable = memo(ProductCategoryTableComp)
