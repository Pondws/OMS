"use client"

import { useRouter } from "next/navigation"
import { useMemo } from "react"

import { Header } from "@/components/layout/header"
import { CreateButton } from "@/components/shared/create-button"
import { DataTable } from "@/components/shared/data-table"
import { DeleteDialog } from "@/components/shared/delete-dialog"
import { useListQuery } from "@/hooks/use-list-query"
import { useRowActions } from "@/hooks/use-row-actions"

import { variantAttributeColumns } from "./variant-attribute.columns"
import { VARIANT_ATTRIBUTE, VARIANT_ATTRIBUTE_SORTS } from "./variant-attribute.const"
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
    sortKeys: VARIANT_ATTRIBUTE_SORTS,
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
        actionButton={<CreateButton config={VARIANT_ATTRIBUTE} />}
      />

      <DataTable
        columns={columns}
        {...tableProps}
        getRowId={(row) => row.id}
        emptyTitle={`ยังไม่มี${VARIANT_ATTRIBUTE.name}`}
        emptyAction={<CreateButton config={VARIANT_ATTRIBUTE} inEmptyState />}
        onRowClick={(row) => router.push(VARIANT_ATTRIBUTE.path.edit(row.id))}
      />

      {dialogProps && <DeleteDialog {...dialogProps} />}
    </div>
  )
}
