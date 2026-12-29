"use client"

import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { DataTable } from "@/components/shared/data-table"
import { Button } from "@/components/ui/button"
import { useListQuery } from "@/hooks/use-list-query"

import { ProductFilters } from "./product-filters"
import { productListColumns } from "./product-list.columns"
import { PRODUCT } from "./product.const"
import { productQueries } from "./product.queries"

const defaultValues = { page: 1, limit: 10, search: "", categoryId: "", status: "" }

// ห้ามห่อด้วย memo เพราะ React จะสร้างตารางใหม่ทุกครั้งที่ Next.js ส่งหน้าใหม่ แถวเดิมจึงหาย
export function ProductTable() {
  const router = useRouter()
  const { values, setFilters, tableProps } = useListQuery({
    defaultValues,
    query: productQueries.list,
    keepPrevious: true,
  })

  return (
    <div className="flex h-full flex-col overflow-hidden p-4">
      <Header
        title={PRODUCT.name}
        actionButton={
          <Button onClick={() => router.push(PRODUCT.path.create)}>
            <Plus />
            {PRODUCT.text("create")}
          </Button>
        }
        filterBox={<ProductFilters values={values} onChange={setFilters} />}
      />

      <DataTable
        columns={productListColumns}
        {...tableProps}
        getRowId={(row) => row.id}
        onRowClick={(row) => router.push(PRODUCT.path.edit(row.id))}
        emptyTitle={`ยังไม่มี${PRODUCT.name}`}
        emptyAction={
          <Button variant="outline" onClick={() => router.push(PRODUCT.path.create)}>
            <Plus />
            {PRODUCT.text("create")}
          </Button>
        }
      />
    </div>
  )
}
