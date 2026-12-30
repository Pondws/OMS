"use client"

import { useRouter } from "next/navigation"

import { CardBody } from "@/components/shared/card-body"
import { CreateButton } from "@/components/shared/create-button"
import { DataTable } from "@/components/shared/data-table"
import { useListQuery } from "@/hooks/use-list-query"
import { useCan } from "@/hooks/use-me"
import { getOrderPath } from "@/lib/order-ref"

import { customerOrderColumns } from "./order.columns"
import { getCreateOrderPath, ORDER, ORDER_SORTS } from "./order.const"
import { toCustomerOrderParams } from "./order.filters"
import { orderQueries } from "./order.queries"

const defaultValues = { page: 1, limit: 10 }

type Props = { customerId: string }

export function CustomerOrders({ customerId }: Props) {
  const canView = useCan(ORDER.feature, "view")
  return canView ? <OrderHistory customerId={customerId} /> : null
}

function OrderHistory({ customerId }: Props) {
  const router = useRouter()
  // อยู่ใน URL เพื่อให้ย้อนกลับจากออเดอร์แล้วยังอยู่หน้าเดิม
  const { tableProps } = useListQuery({
    defaultValues,
    query: (params) => orderQueries.list(toCustomerOrderParams(customerId, params)),
    sortKeys: ORDER_SORTS,
    keepPrevious: true,
  })

  const createOrder = () => router.push(getCreateOrderPath(customerId))

  return (
    <CardBody
      title="ประวัติออเดอร์"
      description="ค่าเริ่มต้นเรียงตามวันรับ ใหม่สุดก่อน"
      action={<CreateButton config={ORDER} onClick={createOrder} />}
    >
      <DataTable
        columns={customerOrderColumns}
        {...tableProps}
        getRowId={(row) => row.id}
        onRowClick={({ id }) => router.push(getOrderPath(id))}
        emptyTitle="ยังไม่มีออเดอร์"
        emptyDescription="เมื่อลูกค้าคนนี้สั่งสินค้า ออเดอร์จะแสดงที่นี่"
      />
    </CardBody>
  )
}
