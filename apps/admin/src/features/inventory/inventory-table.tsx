"use client"

import { useState } from "react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { useListQuery } from "@/hooks/use-list-query"

import { InventorySheet } from "./inventory-sheet"
import { inventoryColumns } from "./inventory.columns"
import { INVENTORY, INVENTORY_SORTS } from "./inventory.const"
import { inventoryQueries } from "./inventory.queries"

const defaultValues = {
  name: "",
  status: "",
  page: 1,
  limit: 10,
}

// ห้ามห่อด้วย memo เพราะ React จะสร้างตารางใหม่ทุกครั้งที่ Next.js ส่งหน้าใหม่ แถวเดิมจึงหาย
export function InventoryTable() {
  const [selectedSkuId, setSelectedSkuId] = useState<string | null>(null)
  const { tableProps } = useListQuery({
    defaultValues,
    query: inventoryQueries.list,
    sortKeys: INVENTORY_SORTS,
    keepPrevious: true,
  })

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header title={INVENTORY.name} />

      <DataTable
        columns={inventoryColumns}
        {...tableProps}
        getRowId={(row) => row.id}
        emptyTitle="ยังไม่มีสต็อกสินค้า"
        emptyDescription="เมื่อสร้างสินค้าแล้ว รหัส SKU ของสินค้าจะแสดงที่นี่"
        onRowClick={(row) => setSelectedSkuId(row.id)}
      />

      <InventorySheet skuId={selectedSkuId} onClose={() => setSelectedSkuId(null)} />
    </div>
  )
}
