"use client"

import { useRouter } from "next/navigation"
import { memo } from "react"
import { Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { Button } from "@/components/ui/button"
import { useListQuery } from "@/hooks/use-list-query"

import { variantAttributeApi } from "./variant-attribute.api"
import { variantAttributeColumns } from "./variant-attribute.columns"
import { VARIANT_ATTRIBUTE } from "./variant-attribute.const"

const defaultValues = { page: 1, limit: 10, startDate: "", endDate: "" }

function VariantAttributeTableComp() {
  const router = useRouter()
  const { tableProps } = useListQuery({
    defaultValues,
    queryKey: VARIANT_ATTRIBUTE.queryKey.list,
    queryFn: variantAttributeApi.getAll,
    keepPrevious: true,
  })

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

      <DataTable columns={variantAttributeColumns} {...tableProps} />
    </div>
  )
}

export const VariantAttributeTable = memo(VariantAttributeTableComp)
