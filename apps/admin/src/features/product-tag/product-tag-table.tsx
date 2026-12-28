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

import { productTagColumns } from "./product-tag.columns"
import { PRODUCT_TAG } from "./product-tag.const"
import {
  productTagQueries,
  useDeleteProductTag,
  useSetProductTagStatus,
} from "./product-tag.queries"

const defaultValues = { page: 1, limit: 10 }

export function ProductTagTable() {
  const router = useRouter()
  const { tableProps } = useListQuery({
    defaultValues,
    query: productTagQueries.list,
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
      <Header
        title={PRODUCT_TAG.name}
        actionButton={
          <Button onClick={() => router.push(PRODUCT_TAG.path.create)}>
            <Plus />
            {PRODUCT_TAG.text("create")}
          </Button>
        }
      />

      <DataTable
        columns={columns}
        {...tableProps}
        emptyTitle={`ยังไม่มี${PRODUCT_TAG.name}`}
        emptyAction={
          <Button variant="outline" onClick={() => router.push(PRODUCT_TAG.path.create)}>
            <Plus />
            {PRODUCT_TAG.text("create")}
          </Button>
        }
        onRowClick={(row) => router.push(PRODUCT_TAG.path.edit(row.id))}
      />

      {dialogProps && <DeleteDialog {...dialogProps} />}
    </div>
  )
}
