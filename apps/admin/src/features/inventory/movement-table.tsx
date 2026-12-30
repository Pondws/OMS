"use client"

import { useRef } from "react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { useListQuery } from "@/hooks/use-list-query"
import { MODULE_PAGES } from "@/lib/module-pages"

import { MOVEMENT_SORTS } from "./inventory.const"
import { inventoryQueries } from "./inventory.queries"
import { MovementFilters } from "./movement-filters"
import { movementColumns } from "./movement.columns"

const defaultValues = { page: 1, limit: 10, skuId: "", reason: "", startDate: "", endDate: "" }

// ห้ามห่อด้วย memo เพราะ React จะสร้างตารางใหม่ทุกครั้งที่ Next.js ส่งหน้าใหม่ แถวเดิมจึงหาย
export function MovementTable() {
  const containerRef = useRef<HTMLDivElement>(null)
  const { values, setFilters, response, tableProps } = useListQuery({
    defaultValues,
    query: inventoryQueries.movements,
    sortKeys: MOVEMENT_SORTS,
    keepPrevious: true,
  })

  // ระหว่างโหลดยังเป็นคำตอบเดิม ซึ่งอาจเป็นของ SKU อื่น
  const filteredSku = response?.filteredSku
  const isStaleSku = tableProps.isLoading && filteredSku?.id !== values.skuId

  const clearFilters = () => {
    tableProps.onClearFilters()
    // ปุ่มที่กดหายไปหลังล้าง โฟกัสจะได้ไม่หลุดไปต้นหน้า
    containerRef.current?.focus()
  }

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="flex h-full flex-col overflow-hidden p-4 outline-none"
    >
      <Header
        title={MODULE_PAGES.movement.name}
        filterBox={
          <MovementFilters
            values={values}
            onChange={(filters) => {
              setFilters(filters)
              if (filters.skuId === "") containerRef.current?.focus()
            }}
            sku={isStaleSku ? undefined : filteredSku}
            isError={tableProps.isError}
            isFiltered={tableProps.isFiltered}
            onClear={clearFilters}
          />
        }
      />

      <DataTable
        columns={movementColumns}
        {...tableProps}
        onClearFilters={clearFilters}
        getRowId={(row) => row.id}
        emptyTitle="ยังไม่มีประวัติสต็อก"
        emptyDescription="เมื่อสต็อกของสินค้าเปลี่ยน รายการจะแสดงที่นี่"
      />
    </div>
  )
}
