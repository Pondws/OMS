"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { CardBody } from "@/components/shared/card-body"
import { CreateButton } from "@/components/shared/create-button"
import { DataTable } from "@/components/shared/data-table"
import { useCan } from "@/hooks/use-me"
import { parseSort, type Sort } from "@/lib/list-sort"
import { getOrderPath } from "@/lib/order-ref"

import { customerOrderColumns } from "./order.columns"
import { getCreateOrderPath, ORDER, ORDER_SORTS } from "./order.const"
import { orderQueries } from "./order.queries"
import type { OrderType } from "./order.types"

/** ต่างจากหน้าออเดอร์ที่ให้งานใกล้ถึงวันรับขึ้นก่อน */
const DEFAULT_SORT = { sortBy: "dueAt", sortDir: "desc" } as const

export function CustomerOrders({ customerId }: { customerId: string }) {
  const router = useRouter()
  const canView = useCan(ORDER.feature, "view")
  const [{ page, limit }, setPaging] = useState({ page: 1, limit: 10 })
  const [sort, setSort] = useState<Sort<OrderType.SortKey>>()
  const { data, isFetching, isError, refetch } = useQuery({
    ...orderQueries.list({ customerId, page, limit, ...(sort ?? DEFAULT_SORT) }),
    placeholderData: keepPreviousData,
    enabled: canView,
  })

  if (!canView) return null

  const createOrder = () => router.push(getCreateOrderPath(customerId))

  return (
    <CardBody
      title="ประวัติออเดอร์"
      description="ค่าเริ่มต้นเรียงตามวันรับ ใหม่สุดก่อน"
      action={<CreateButton config={ORDER} onClick={createOrder} />}
    >
      <DataTable
        columns={customerOrderColumns}
        data={data?.data ?? []}
        isLoading={isFetching}
        isError={isError}
        onRetry={refetch}
        page={page}
        limit={limit}
        total={data?.meta.total ?? 0}
        totalPages={data?.meta.totalPages ?? 0}
        onPageChange={(nextPage, nextLimit) => setPaging({ page: nextPage, limit: nextLimit })}
        onLimitChange={(nextLimit) => setPaging({ page: 1, limit: nextLimit })}
        sort={{
          keys: ORDER_SORTS,
          value: sort,
          onChange: (next) => {
            setSort(next && parseSort(ORDER_SORTS, next))
            setPaging({ page: 1, limit })
          },
        }}
        getRowId={(row) => row.id}
        onRowClick={({ id }) => router.push(getOrderPath(id))}
        emptyTitle="ยังไม่มีออเดอร์"
        emptyDescription="เมื่อลูกค้าคนนี้สั่งสินค้า ออเดอร์จะแสดงที่นี่"
      />
    </CardBody>
  )
}
