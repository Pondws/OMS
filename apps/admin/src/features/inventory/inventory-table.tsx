"use client"

import Link from "next/link"
import { useState } from "react"
import { History } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { buttonVariants } from "@/components/ui/button"
import { useListQuery } from "@/hooks/use-list-query"
import { MODULE_PAGES } from "@/lib/module-pages"
import { cn } from "@/lib/utils"

import { InventorySheet } from "./inventory-sheet"
import { inventoryColumns } from "./inventory.columns"
import { INVENTORY } from "./inventory.const"
import { inventoryQueries } from "./inventory.queries"

const defaultValues = {
  name: "",
  status: "",
  page: 1,
  limit: 10,
}

export function InventoryTable() {
  const [selectedSkuId, setSelectedSkuId] = useState<string | null>(null)
  const { tableProps } = useListQuery({
    defaultValues,
    query: inventoryQueries.list,
  })

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header
        title={INVENTORY.name}
        actionButton={
          <Link
            href={INVENTORY.movementsPath()}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <History />
            {MODULE_PAGES.movement.name}
          </Link>
        }
      />

      <DataTable
        columns={inventoryColumns}
        {...tableProps}
        emptyTitle="ยังไม่มีสต็อกสินค้า"
        emptyDescription="เมื่อสร้างสินค้าแล้ว รหัส SKU ของสินค้าจะแสดงที่นี่"
        onRowClick={(row) => setSelectedSkuId(row.id)}
      />

      <InventorySheet skuId={selectedSkuId} onClose={() => setSelectedSkuId(null)} />
    </div>
  )
}
