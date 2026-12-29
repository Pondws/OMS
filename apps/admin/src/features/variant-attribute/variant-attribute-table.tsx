"use client"

import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { Button } from "@/components/ui/button"
import { useListQuery } from "@/hooks/use-list-query"

import { variantAttributeColumns } from "./variant-attribute.columns"
import { VARIANT_ATTRIBUTE } from "./variant-attribute.const"
import { variantAttributeQueries } from "./variant-attribute.queries"

const defaultValues = { page: 1, limit: 10, startDate: "", endDate: "" }

// ห้ามห่อด้วย memo เพราะ React จะสร้างตารางใหม่ทุกครั้งที่ Next.js ส่งหน้าใหม่ แถวเดิมจึงหาย
export function VariantAttributeTable() {
  const router = useRouter()
  const { tableProps } = useListQuery({
    defaultValues,
    query: variantAttributeQueries.list,
    keepPrevious: true,
  })

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header
        title={VARIANT_ATTRIBUTE.name}
        actionButton={
          <Button onClick={() => router.push(VARIANT_ATTRIBUTE.path.create)}>
            <Plus />
            {VARIANT_ATTRIBUTE.text("create")}
          </Button>
        }
      />

      <DataTable
        columns={variantAttributeColumns}
        {...tableProps}
        emptyTitle={`ยังไม่มี${VARIANT_ATTRIBUTE.name}`}
        emptyAction={
          <Button variant="outline" onClick={() => router.push(VARIANT_ATTRIBUTE.path.create)}>
            <Plus />
            {VARIANT_ATTRIBUTE.text("create")}
          </Button>
        }
        onRowClick={(row) => router.push(VARIANT_ATTRIBUTE.path.edit(row.id))}
      />
    </div>
  )
}
