"use client"

import { useRouter } from "next/navigation"
import { useRef } from "react"
import { useQuery } from "@tanstack/react-query"

import { Header } from "@/components/layout/header"
import { CreateButton } from "@/components/shared/create-button"
import { DataTable } from "@/components/shared/data-table"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { useListQuery } from "@/hooks/use-list-query"
import { clearedFilters, hasActiveFilters } from "@/lib/list-filters"
import { getOrderPath } from "@/lib/order-ref"

import { OrderFilters } from "./order-filters"
import { OrderViews } from "./order-views"
import { orderColumns } from "./order.columns"
import { ORDER, ORDER_SORTS, VIEW_TEXT } from "./order.const"
import { clearableFilters, defaultOrderFilters, normalizeOrderFilters } from "./order.filters"
import { orderQueries } from "./order.queries"
import type { OrderType } from "./order.types"

export function OrderTable() {
  const router = useRouter()
  const containerRef = useRef<HTMLDivElement>(null)
  const { values, setFilters, tableProps } = useListQuery({
    defaultValues: defaultOrderFilters,
    query: orderQueries.list,
    sortKeys: ORDER_SORTS,
    normalize: normalizeOrderFilters,
    keepPrevious: true,
  })
  const counts = useQuery(orderQueries.counts())
  const isFiltered = hasActiveFilters(clearableFilters, values)

  const reload = () => {
    void tableProps.onRetry()
    void counts.refetch()
  }

  const changeView = (view: OrderType.View) => {
    setFilters(normalizeOrderFilters({ ...values, view }))
    // ไม่งั้นตัวเลขบนแท็บอาจเก่ากว่ารายการที่เพิ่งโหลด
    void counts.refetch()
  }

  const clearFilters = () => {
    setFilters(clearedFilters(clearableFilters))
    // ปุ่มที่กดหายไปหลังล้าง โฟกัสจะได้ไม่หลุดไปต้นหน้า
    containerRef.current?.focus()
  }

  return (
    <Tabs
      value={values.view}
      onValueChange={changeView}
      ref={containerRef}
      tabIndex={-1}
      className="h-full gap-0 overflow-hidden p-4 outline-none"
    >
      <Header
        title={ORDER.name}
        actionButton={<CreateButton config={ORDER} />}
        filterBox={
          <div className="space-y-3">
            <OrderViews counts={counts.data} />
            <OrderFilters
              values={values}
              onChange={setFilters}
              isFiltered={isFiltered}
              onClear={clearFilters}
            />
          </div>
        }
      />

      <TabsContent value={values.view} className="min-h-0">
        <DataTable
          columns={orderColumns}
          {...tableProps}
          onRetry={reload}
          isFiltered={isFiltered}
          onClearFilters={clearFilters}
          getRowId={(row) => row.id}
          onRowClick={({ id }) => router.push(getOrderPath(id))}
          emptyTitle={
            values.view === "all"
              ? `ยังไม่มี${ORDER.name}`
              : `ไม่มี${ORDER.name}ในมุมมอง "${VIEW_TEXT[values.view]}"`
          }
          emptyAction={values.view === "all" && <CreateButton config={ORDER} inEmptyState />}
        />
      </TabsContent>
    </Tabs>
  )
}
