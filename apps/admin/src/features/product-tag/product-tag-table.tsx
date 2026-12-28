"use client"

import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { Button } from "@/components/ui/button"
import { useListQuery } from "@/hooks/use-list-query"

import { productTagColumns } from "./product-tag.columns"
import { PRODUCT_TAG } from "./product-tag.const"
import { productTagQueries } from "./product-tag.queries"

const defaultValues = { page: 1, limit: 10 }

export function ProductTagTable() {
  const router = useRouter()
  const { tableProps } = useListQuery({
    defaultValues,
    query: productTagQueries.list,
  })

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header
        title={PRODUCT_TAG.name}
        actionButton={
          <Button onClick={() => router.push(PRODUCT_TAG.path.create)} size="lg">
            <Plus />
            {PRODUCT_TAG.text("create")}
          </Button>
        }
      />

      <DataTable
        columns={productTagColumns}
        {...tableProps}
        onRowClick={(row) => router.push(PRODUCT_TAG.path.edit(row.id))}
      />
    </div>
  )
}
