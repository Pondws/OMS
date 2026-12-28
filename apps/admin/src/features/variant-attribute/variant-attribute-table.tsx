"use client"

import { useRouter } from "next/navigation"
import { memo, useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import omitBy from "lodash/omitBy"
import { Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { Button } from "@/components/ui/button"
import { useTableQuery } from "@/hooks/use-table-query"
import { Helper } from "@/lib/helper-function"

import { variantAttributeApi } from "./variant-attribute.api"
import { variantAttributeColumns } from "./variant-attribute.columns"
import { VARIANT_ATTRIBUTE } from "./variant-attribute.const"

const DEFAULT_QUERY = { page: 1, limit: 10, startDate: "", endDate: "" }

function VariantAttributeTableComp() {
  const router = useRouter()
  const { queryValues, updateQuery } = useTableQuery()

  const [query, setQuery] = useState(() => {
    const initial = { ...DEFAULT_QUERY, ...queryValues }
    return {
      ...initial,
      page: Number(initial.page) || DEFAULT_QUERY.page,
      limit: Number(initial.limit) || DEFAULT_QUERY.limit,
    }
  })
  const params = omitBy(query, Helper.omitEmptyField)

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: VARIANT_ATTRIBUTE.queryKey.list(params),
    queryFn: () => variantAttributeApi.getAll(params),
    placeholderData: keepPreviousData,
  })

  const changePage = (page: number, limit: number) => {
    setQuery((prev) => ({ ...prev, page, limit }))
    updateQuery({ page, limit })
  }

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header
        title={VARIANT_ATTRIBUTE.name}
        actionButton={
          <Button size="lg" onClick={() => router.push(VARIANT_ATTRIBUTE.path("create"))}>
            <Plus />
            {VARIANT_ATTRIBUTE.text("create")}
          </Button>
        }
      />

      <DataTable
        columns={variantAttributeColumns}
        data={data?.data ?? []}
        isLoading={isFetching}
        isError={isError}
        onRetry={refetch}
        page={query.page}
        limit={query.limit}
        total={data?.meta?.total ?? 0}
        totalPages={data?.meta?.totalPages ?? 0}
        onPageChange={changePage}
        onLimitChange={(limit) => changePage(1, limit)}
      />
    </div>
  )
}

export const VariantAttributeTable = memo(VariantAttributeTableComp)
