"use client"

import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"

import { DeleteDialog, type DeleteDialogProps } from "@/components/shared/delete-dialog"
import { ErrorState } from "@/components/shared/error-state"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { NewTabLink } from "@/components/shared/new-tab-link"
import { handleError } from "@/lib/handle-error"
import { formatOrderNumber, getOrderPath } from "@/lib/order-ref"
import { NO_DELETE_TEXT } from "@/lib/permissions"

import { CUSTOMER } from "./customer.const"
import { describeOpenMoney } from "./customer.open-money"
import { customerQueries, type useDeleteCustomer } from "./customer.queries"
import type { CustomerType } from "./customer.types"

type Props = {
  customer: Pick<CustomerType.Detail, "id" | "name">
  canDelete: boolean
  remove: ReturnType<typeof useDeleteCustomer>
} & Pick<DeleteDialogProps, "open" | "onClose" | "getReturnFocus">

export function DeleteCustomerDialog({
  customer,
  canDelete,
  remove,
  open,
  onClose,
  getReturnFocus,
}: Props) {
  const router = useRouter()
  const { data, isError, fetchStatus, refetch } = useQuery({
    ...customerQueries.openMoney(customer.id),
    enabled: open && canDelete,
  })
  // ข้อมูลจากการเปิดครั้งก่อนอาจเก่าแล้ว จึงใช้ได้เมื่อโหลดรอบนี้เสร็จเท่านั้น
  const orders = !isError && fetchStatus === "idle" ? data : undefined

  const confirm = () => {
    if (!orders) return
    remove.mutate(
      { id: customer.id, shownOrderIds: orders.map(({ id }) => id) },
      {
        onSuccess: () => {
          toast.success("ลบลูกค้าแล้ว")
          router.replace(CUSTOMER.path.list)
        },
      },
    )
  }

  return (
    <DeleteDialog
      open={open}
      title={`ลบลูกค้า "${customer.name}" หรือไม่`}
      description="ชื่อ เบอร์ อีเมล ที่อยู่ การแพ้อาหาร โน้ต และเหตุผลที่เลื่อนนัดจะถูกล้างทั้งในข้อมูลลูกค้าและออเดอร์เก่า กู้คืนไม่ได้ ส่วนยอดออเดอร์ สลิปโอนเงิน รายละเอียดสินค้า รูปตัวอย่างเค้ก และเหตุผลอื่นที่บันทึกไว้ยังเก็บเป็นหลักฐาน"
      error={remove.error ? handleError(remove.error) : canDelete ? undefined : NO_DELETE_TEXT}
      isPending={remove.isPending}
      deleteText={CUSTOMER.text("delete")}
      deleteDisabled={!canDelete || !orders}
      onDelete={confirm}
      onClose={onClose}
      getReturnFocus={getReturnFocus}
    >
      {canDelete &&
        (orders ? (
          orders.length > 0 && <OpenMoneyOrders orders={orders} />
        ) : fetchStatus === "fetching" ? (
          <FormSkeleton />
        ) : (
          <ErrorState
            title="ตรวจเงินค้างของลูกค้าไม่สำเร็จ"
            description="ยังลบไม่ได้จนกว่าจะรู้ว่ามีออเดอร์ไหนที่ยังมีเงินค้าง"
            onRetry={refetch}
          />
        ))}
    </DeleteDialog>
  )
}

function OpenMoneyOrders({ orders }: { orders: CustomerType.OpenMoneyOrder[] }) {
  return (
    <div className="space-y-2 text-sm">
      <div role="status">
        <p className="font-semibold text-warning">
          ยังมีเงินค้างอยู่ {orders.length.toLocaleString()} ออเดอร์
        </p>
        <p>ลบแล้วจะไม่เหลือชื่อและเบอร์ในระบบ ติดต่อลูกค้าคนนี้เรื่องเงินไม่ได้อีก</p>
      </div>
      <ul className="max-h-60 divide-y overflow-y-auto rounded-md border">
        {orders.map((order) => (
          <li key={order.id} className="flex items-baseline justify-between gap-4 px-3 py-2">
            <NewTabLink href={getOrderPath(order.id)}>{formatOrderNumber(order.number)}</NewTabLink>
            <span className="min-w-0 text-right tabular-nums">
              {describeOpenMoney(order).map((text) => (
                <span key={text} className="block">
                  {text}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
