"use client"

import { memo } from "react"
import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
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
          <Button onClick={() => router.push(PRODUCT_TAG.path("create"))} size="lg">
            <Plus />
            {PRODUCT_TAG.text("create")}
          </Button>
        }
      />

      <DataTable columns={PRODUCT_TAG.columns} {...tableProps} />
    </div>
  )
}

export const ProductTagTable = memo(ProductTagTableComp)
