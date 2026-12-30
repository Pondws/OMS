"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { CardBody } from "@/components/shared/card-body"
import { CreateButton } from "@/components/shared/create-button"
import { DataTable } from "@/components/shared/data-table"
import { useCan } from "@/hooks/use-me"
import { getOrderPath } from "@/lib/order-ref"

import { customerOrderColumns } from "./order.columns"
import { getCreateOrderPath, ORDER } from "./order.const"
import { orderQueries } from "./order.queries"

export function CustomerOrders({ customerId }: { customerId: string }) {
  const router = useRouter()
  const canView = useCan(ORDER.feature, "view")
  const [{ page, limit }, setPaging] = useState({ page: 1, limit: 10 })
  const { data, isFetching, isError, refetch } = useQuery({
    ...orderQueries.list({ customerId, page, limit, sort: "dueAtDesc" }),
    placeholderData: keepPreviousData,
    enabled: canView,
  })

  if (!canView) return null

  const createOrder = () => router.push(getCreateOrderPath(customerId))

  return (
    <CardBody
      title="ประวัติออเดอร์"
      description="เรียงตามวันรับ ใหม่สุดก่อน"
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
        getRowId={(row) => row.id}
        onRowClick={({ id }) => router.push(getOrderPath(id))}
        emptyTitle="ยังไม่มีออเดอร์"
        emptyDescription="เมื่อลูกค้าคนนี้สั่งสินค้า ออเดอร์จะแสดงที่นี่"
      />
    </CardBody>
  )
}
