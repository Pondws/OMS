"use client"

import { useRouter } from "next/navigation"
import { memo } from "react"
import { Plus } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"

import { Header } from "@/components/layout/header"
import { DatePicker } from "@/components/shared/date-picker"
import { Button } from "@/components/ui/button"
import { useTableQuery } from "@/hooks/use-table-query"

import { PRODUCT } from "./product.const"

const defaultValues = {
  name: "",
  status: "",
  page: 1,
  limit: 10,
  dateType: "createdAt",
  startDate: "",
  endDate: "",
}

function ProductTableComp() {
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

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header
        title={PRODUCT.name}
        actionButton={
          <Button onClick={() => router.push(PRODUCT.path("create"))} size="lg">
            <Plus />
            {PRODUCT.text("create")}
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
          </>
        }
      />
    </div>
  )
}

export const ProductTable = memo(ProductTableComp)
