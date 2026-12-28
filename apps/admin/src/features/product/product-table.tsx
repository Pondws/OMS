"use client"

import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DatePicker } from "@/components/shared/date-picker"
import { Button } from "@/components/ui/button"
import { useTableQuery } from "@/hooks/use-table-query"
import { parseListParams } from "@/lib/parse-list-params"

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

export function ProductTable() {
  const router = useRouter()
  const { queryValues, updateQuery } = useTableQuery()

  const values = parseListParams(defaultValues, queryValues)

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header
        title={PRODUCT.name}
        actionButton={
          <Button onClick={() => router.push(PRODUCT.path.create)} size="lg">
            <Plus />
            {PRODUCT.text("create")}
          </Button>
        }
        filterBox={
          <DatePicker
            dateTypeValue={values.dateType}
            onDateTypeChange={(dateType) => updateQuery({ dateType, page: 1 })}
            startDate={values.startDate}
            endDate={values.endDate}
            onDateRangeChange={({ startDate, endDate }) =>
              updateQuery({ startDate, endDate, page: 1 })
            }
          />
        }
      />
    </div>
  )
}
