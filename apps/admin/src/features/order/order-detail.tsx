"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { Pencil } from "lucide-react"

import { Header } from "@/components/layout/header"
import { CardBody } from "@/components/shared/card-body"
import { ErrorState } from "@/components/shared/error-state"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { OldDataNotice } from "@/components/shared/old-data-notice"
import { Button, buttonVariants } from "@/components/ui/button"
import { OrderPayments } from "@/features/payment"
import { formatThaiDateTime } from "@/lib/day"
import { isNotFoundError } from "@/lib/handle-error"
import { isShowingOldData } from "@/lib/old-data"
import { formatOrderNumber } from "@/lib/order-ref"
import { isImageLinkOld } from "@/lib/signed-link"

import { OrderActivities } from "./order-activities"
import { OrderAllergies } from "./order-allergies"
import { OrderItems } from "./order-items"
import { DepositMissingNotice, OrderMoney } from "./order-money"
import { backToListLink, OrderNotFound } from "./order-not-found"
import { OrderCustomer, OrderDelivery } from "./order-people"
import { OrderProgress } from "./order-progress"
import { RESCHEDULE_BLOCKED_ID, RescheduleAction } from "./order-reschedule-dialog"
import { NextStepNotice, OrderStatusActions } from "./order-status-actions"
import { OrderStatusBadge } from "./order-status-badge"
import { CHANNEL_TEXT, getEditOrderPath, ORDER } from "./order.const"
import { orderQueries } from "./order.queries"
import type { OrderType } from "./order.types"
import { PaymentStatus } from "./payment-status"

/** id ของเหตุผลที่แก้ไขไม่ได้ ซึ่งแสดงแยกจากปุ่ม */
const EDIT_BLOCKED_ID = "order-edit-blocked"

function EditAction({ order: { id, editing } }: { order: OrderType.Detail }) {
  if (!editing) return null
  if (!editing.isAllowed) {
    return (
      <Button variant="outline" disabled aria-describedby={EDIT_BLOCKED_ID}>
        <Pencil />
        แก้ไข
      </Button>
    )
  }
  return (
    <Link href={getEditOrderPath(id)} className={buttonVariants({ variant: "outline" })}>
      <Pencil />
      แก้ไข
    </Link>
  )
}

export function OrderDetail({ id }: { id: string }) {
  const query = useQuery(orderQueries.detail(id))
  const { data, isFetching, error, refetch } = query

  if (isNotFoundError(error)) return <OrderNotFound />

  if (data) {
    const reloadOldImages = () => {
      // หลายรูปเสียพร้อมกันได้ ให้โหลดครั้งเดียว
      if (isImageLinkOld(data.linksLoadedAt, Date.now())) void refetch({ cancelRefetch: false })
    }
    return (
      <OrderContent
        order={data}
        onImageError={reloadOldImages}
        notice={
          isShowingOldData(query) && (
            <OldDataNotice
              description="ข้อมูลด้านล่างอาจไม่ใช่ล่าสุด รวมถึงการแพ้อาหาร"
              isLoading={isFetching}
              onRetry={() => void refetch()}
            />
          )
        }
      />
    )
  }

  return (
    <div className="p-4">
      <Header title={ORDER.name} actionButton={backToListLink} />
      <CardBody>
        {isFetching ? <FormSkeleton fields={4} /> : <ErrorState onRetry={refetch} />}
      </CardBody>
    </div>
  )
}

function OrderContent({
  order,
  notice,
  onImageError,
}: {
  order: OrderType.Detail
  notice: ReactNode
  onImageError: () => void
}) {
  return (
    <div className="p-4">
      <Header
        title={`${ORDER.name} ${formatOrderNumber(order.number)}`}
        actionButton={
          <>
            {backToListLink}
            <EditAction order={order} />
            <RescheduleAction key={`reschedule-${order.id}`} order={order} />
            <OrderStatusActions key={order.id} order={order} />
          </>
        }
        filterBox={
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <OrderStatusBadge status={order.status} />
            <PaymentStatus status={order.money.paymentStatus} />
            <span className="text-muted-foreground-strong">
              ช่องทาง {CHANNEL_TEXT[order.channel]} · สั่งเมื่อ {formatThaiDateTime(order.createdAt)}
            </span>
            {order.editing && !order.editing.isAllowed && (
              <span id={EDIT_BLOCKED_ID}>แก้ไขไม่ได้: {order.editing.blocker}</span>
            )}
            {order.rescheduling && !order.rescheduling.isAllowed && (
              <span id={RESCHEDULE_BLOCKED_ID}>เลื่อนนัดไม่ได้: {order.rescheduling.blocker}</span>
            )}
          </div>
        }
      />

      <div className="@container space-y-4">
        {notice}
        <DepositMissingNotice money={order.money} />
        <NextStepNotice steps={order.statusSteps} />
        <OrderAllergies
          customerAllergies={order.customer?.allergies}
          allergyNote={order.allergyNote}
        />
        <OrderProgress order={order} />

        {/* เช็กพื้นที่จริงด้วย เพราะ lg: ไม่เปลี่ยนตามขนาดตัวอักษรของหน้า */}
        <div className="grid grid-cols-1 items-start gap-4 lg:@2xl:grid-cols-3">
          <div className="min-w-0 space-y-4 lg:@2xl:col-span-2">
            <OrderItems order={order} onImageError={onImageError} />
            <OrderMoney order={order} />
            <OrderPayments
              key={order.id}
              orderId={order.id}
              orderName={`${ORDER.name} ${formatOrderNumber(order.number)}`}
              money={order.money}
              payments={order.payments}
              isCompleted={order.status === "COMPLETED"}
              onImageError={onImageError}
            />
            <OrderActivities order={order} />
          </div>
          <div className="min-w-0 space-y-4">
            <OrderDelivery order={order} />
            <OrderCustomer order={order} />
          </div>
        </div>
      </div>
    </div>
  )
}
