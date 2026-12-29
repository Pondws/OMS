"use client"

import { useRouter } from "next/navigation"
import { useMemo } from "react"
import { Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { DeleteDialog } from "@/components/shared/delete-dialog"
import { Button } from "@/components/ui/button"
import { useListQuery } from "@/hooks/use-list-query"
import { useRowActions } from "@/hooks/use-row-actions"

import { variantAttributeColumns } from "./variant-attribute.columns"
import { VARIANT_ATTRIBUTE } from "./variant-attribute.const"
import {
  useDeleteVariantAttribute,
  useSetVariantAttributeStatus,
  variantAttributeQueries,
} from "./variant-attribute.queries"

const defaultValues = { page: 1, limit: 10, startDate: "", endDate: "" }

// ห้ามห่อด้วย memo เพราะ React จะสร้างตารางใหม่ทุกครั้งที่ Next.js ส่งหน้าใหม่ แถวเดิมจึงหาย
export function VariantAttributeTable() {
  const router = useRouter()
  const { tableProps } = useListQuery({
    defaultValues,
    query: variantAttributeQueries.list,
    keepPrevious: true,
  })

  const { actions, dialogProps, containerRef } = useRowActions({
    config: VARIANT_ATTRIBUTE,
    rows: tableProps.data,
    canDetach: false,
    setStatus: useSetVariantAttributeStatus(),
    remove: useDeleteVariantAttribute(),
  })
  const columns = useMemo(() => variantAttributeColumns(actions), [actions])

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="flex h-full flex-col overflow-hidden p-4 outline-none"
    >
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
        columns={columns}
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

      {dialogProps && <DeleteDialog {...dialogProps} />}
    </div>
  )
}
