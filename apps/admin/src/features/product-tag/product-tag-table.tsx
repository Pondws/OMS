"use client"

import { useRouter } from "next/navigation"
import { useMemo } from "react"

import { Header } from "@/components/layout/header"
import { CreateButton } from "@/components/shared/create-button"
import { DataTable } from "@/components/shared/data-table"
import { DeleteDialog } from "@/components/shared/delete-dialog"
import { useListQuery } from "@/hooks/use-list-query"
import { useRowActions } from "@/hooks/use-row-actions"

import { productTagColumns } from "./product-tag.columns"
import { PRODUCT_TAG, PRODUCT_TAG_SORTS } from "./product-tag.const"
import {
  productTagQueries,
  useDeleteProductTag,
  useSetProductTagStatus,
} from "./product-tag.queries"

const defaultValues = { page: 1, limit: 10 }

// ห้ามห่อด้วย memo เพราะ React จะสร้างตารางใหม่ทุกครั้งที่ Next.js ส่งหน้าใหม่ แถวเดิมจึงหาย
export function ProductTagTable() {
  const router = useRouter()
  const { tableProps } = useListQuery({
    defaultValues,
    query: productTagQueries.list,
    sortKeys: PRODUCT_TAG_SORTS,
    keepPrevious: true,
  })

  const { actions, dialogProps, containerRef } = useRowActions({
    config: PRODUCT_TAG,
    rows: tableProps.data,
    canDetach: true,
    setStatus: useSetProductTagStatus(),
    remove: useDeleteProductTag(),
  })
  const columns = useMemo(() => productTagColumns(actions), [actions])

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="flex h-full flex-col overflow-hidden p-4 outline-none"
    >
      <Header title={PRODUCT_TAG.name} actionButton={<CreateButton config={PRODUCT_TAG} />} />

      <DataTable
        columns={columns}
        {...tableProps}
        getRowId={(row) => row.id}
        emptyTitle={`ยังไม่มี${PRODUCT_TAG.name}`}
        emptyAction={<CreateButton config={PRODUCT_TAG} inEmptyState />}
        onRowClick={(row) => router.push(PRODUCT_TAG.path.edit(row.id))}
      />

      {dialogProps && <DeleteDialog {...dialogProps} />}
    </div>
  )
}
