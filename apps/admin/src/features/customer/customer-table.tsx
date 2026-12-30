"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { Header } from "@/components/layout/header"
import { CreateButton } from "@/components/shared/create-button"
import { DataTable } from "@/components/shared/data-table"
import { SearchInput } from "@/components/shared/search-input"
import { useListQuery } from "@/hooks/use-list-query"

import { CustomerFormSheet } from "./customer-form-sheet"
import { customerColumns } from "./customer.columns"
import { ADD_CUSTOMER_TEXT, CUSTOMER, CUSTOMER_SORTS, MAX_SEARCH_LENGTH } from "./customer.const"
import { getInitialFromSearch } from "./customer.phone"
import { customerQueries } from "./customer.queries"
import type { CustomerType } from "./customer.types"

const defaultValues = { page: 1, limit: 10, search: "" }

// ห้ามห่อด้วย memo เพราะ React จะสร้างตารางใหม่ทุกครั้งที่ Next.js ส่งหน้าใหม่ แถวเดิมจึงหาย
export function CustomerTable() {
  const router = useRouter()
  const { values, setFilters, tableProps } = useListQuery({
    defaultValues,
    query: customerQueries.list,
    sortKeys: CUSTOMER_SORTS,
    keepPrevious: true,
  })
  const [isAdding, setIsAdding] = useState(false)
  const [initial, setInitial] = useState<CustomerType.Initial>()

  const add = (next?: CustomerType.Initial) => {
    setInitial(next)
    setIsAdding(true)
  }
  const openDetail = ({ id }: { id: string }) => router.push(CUSTOMER.path.edit(id))

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header
        title={CUSTOMER.name}
        actionButton={
          <CreateButton config={CUSTOMER} label={ADD_CUSTOMER_TEXT} onClick={() => add()} />
        }
        filterBox={
          <SearchInput
            className="w-80"
            label="ค้นหาชื่อ เบอร์โทร หรืออีเมล"
            maxLength={MAX_SEARCH_LENGTH}
            value={values.search}
            onChange={(search) => setFilters({ search })}
          />
        }
      />

      <DataTable
        columns={customerColumns}
        {...tableProps}
        getRowId={(row) => row.id}
        onRowClick={openDetail}
        emptyTitle={`ยังไม่มี${CUSTOMER.name}`}
        emptyAction={
          <CreateButton
            config={CUSTOMER}
            inEmptyState
            label={ADD_CUSTOMER_TEXT}
            onClick={() => add()}
          />
        }
        noMatchAction={
          <CreateButton
            config={CUSTOMER}
            inEmptyState
            label="เพิ่มลูกค้าจากคำที่ค้น"
            onClick={() => add(getInitialFromSearch(values.search))}
          />
        }
      />

      <CustomerFormSheet
        open={isAdding}
        initial={initial}
        onClose={() => setIsAdding(false)}
        onSelect={openDetail}
      />
    </div>
  )
}
