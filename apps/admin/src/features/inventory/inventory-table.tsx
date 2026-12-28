"use client"

import { memo, useState } from "react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { useListQuery } from "@/hooks/use-list-query"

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
  const [selectedSkuId, setSelectedSkuId] = useState<string | null>(null)
  const { tableProps } = useListQuery({
    defaultValues,
    queryKey: INVENTORY.queryKey.list,
    queryFn: inventoryApi.getAll,
  })

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header title={INVENTORY.name} />

      <DataTable
        columns={inventoryColumns}
        {...tableProps}
        onRowClick={(row) => setSelectedSkuId(row.id)}
      />

      <InventorySheet skuId={selectedSkuId} onClose={() => setSelectedSkuId(null)} />
    </div>
  )
}

export const InventoryTable = memo(InventoryTableComp)
