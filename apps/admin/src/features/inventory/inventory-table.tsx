"use client"

import { memo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import omitBy from "lodash/omitBy"
import { useForm, useWatch } from "react-hook-form"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { useTableQuery } from "@/hooks/use-table-query"
import { Helper } from "@/lib/helper-function"

import { InventorySheet } from "./inventory-sheet"
import { inventoryApi } from "./inventory.api"
import { inventoryColumns } from "./inventory.columns"
import { INVENTORY } from "./inventory.const"

const defaultValues = {
  name: "",
  status: "",
  page: 1,
  limit: 10,
}

function InventoryTableComp() {
  const { queryValues, updateQuery } = useTableQuery()

  const { control, setValue } = useForm({
    defaultValues: {
      ...defaultValues,
      ...queryValues,
    },
  })

  const [selectedSkuId, setSelectedSkuId] = useState<string | null>(null)

  const value = useWatch({ control })
  const apiValue = omitBy(value, Helper.omitEmptyField)
  // const selectSku = (skuId: string | null) => updateQuery({ sku: skuId ?? undefined })

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["inventory", apiValue],
    queryFn: () => inventoryApi.getAll(apiValue),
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
      <Header title={INVENTORY.name} />

      <DataTable
        columns={inventoryColumns}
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
        onRowClick={(row) => setSelectedSkuId(row.id)}
      />

      <InventorySheet skuId={selectedSkuId} onClose={() => setSelectedSkuId(null)} />
    </div>
  )
}

export const InventoryTable = memo(InventoryTableComp)
