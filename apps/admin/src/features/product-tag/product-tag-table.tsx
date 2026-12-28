"use client"

import { useRouter } from "next/navigation"
import { memo } from "react"
import { Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { Button } from "@/components/ui/button"
import { useListQuery } from "@/hooks/use-list-query"

import { productTagApi } from "./product-tag.api"
import { PRODUCT_TAG } from "./product-tag.const"

const defaultValues = { page: 1, limit: 10 }

function ProductTagTableComp() {
  const router = useRouter()
  const { tableProps } = useListQuery({
    defaultValues,
    queryKey: PRODUCT_TAG.queryKey.list,
    queryFn: productTagApi.getAll,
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
        columns={PRODUCT_TAG.columns}
        {...tableProps}
        onRowClick={(row) => router.push(PRODUCT_TAG.path.edit(row.id))}
      />
    </div>
  )
}

export const ProductTagTable = memo(ProductTagTableComp)
