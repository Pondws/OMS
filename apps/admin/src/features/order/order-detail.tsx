"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, SearchX } from "lucide-react"

import { Header } from "@/components/layout/header"
import { AllergyAlert } from "@/components/shared/allergy-alert"
import { CardBody } from "@/components/shared/card-body"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { buttonVariants } from "@/components/ui/button"
import { formatThaiDateTime } from "@/lib/day"
import { isNotFoundError } from "@/lib/handle-error"

import { OldDataNotice } from "./old-data-notice"
import { OrderActivities } from "./order-activities"
import { OrderItems } from "./order-items"
import { OrderMoney } from "./order-money"
import { OrderCustomer, OrderDelivery } from "./order-people"
import { OrderProgress } from "./order-progress"
import { OrderStatusBadge } from "./order-status-badge"
import { CHANNEL_TEXT, formatOrderNumber, ORDER } from "./order.const"
import { isImageLinkOld, isShowingOldData, orderQueries } from "./order.queries"
import type { OrderType } from "./order.types"
import { PaymentStatus } from "./payment-status"

const backLink = (
  <Link href={ORDER.path.list} className={buttonVariants({ variant: "outline" })}>
    <ArrowLeft />
    กลับ
  </Link>
)

export function OrderDetail({ id }: { id: string }) {
  const query = useQuery(orderQueries.detail(id))
  const { data, dataUpdatedAt, isFetching, error, refetch } = query

  if (isNotFoundError(error)) {
    return (
      <EmptyState
        icon={SearchX}
        title="ไม่พบออเดอร์นี้"
        description="ลิงก์อาจไม่ถูกต้อง ลองค้นด้วยเลขออเดอร์ในหน้ารายการ"
        action={backLink}
      />
    )
  }

  if (data) {
    const reloadOldImages = () => {
      // หลายรูปเสียพร้อมกันได้ ให้โหลดครั้งเดียว
      if (isImageLinkOld(dataUpdatedAt, Date.now())) void refetch({ cancelRefetch: false })
    }
    return (
      <OrderContent
        order={data}
        onImageError={reloadOldImages}
        notice={
          isShowingOldData(query) && (
            <OldDataNotice isLoading={isFetching} onRetry={() => void refetch()} />
          )
        }
      />
    )
  }

  return (
    <div className="p-4">
      <Header title={ORDER.name} actionButton={backLink} />
      <CardBody>
        {isFetching ? <FormSkeleton fields={4} /> : <ErrorState onRetry={refetch} />}
      </CardBody>
    </div>
  )
}

function OrderAllergies({ order }: { order: OrderType.Detail }) {
  const sources = [
    { label: "ข้อมูลลูกค้าตอนนี้", text: order.customer?.allergies },
    { label: "แจ้งในออเดอร์นี้", text: order.allergyNote },
  ].filter(({ text }) => text)
  if (sources.length === 0) return null

  return (
    <AllergyAlert>
      <dl className="space-y-1">
        {sources.map(({ label, text }) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground-strong">{label}</dt>
            <dd className="font-medium whitespace-pre-line">{text}</dd>
          </div>
        ))}
      </dl>
    </AllergyAlert>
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
        actionButton={backLink}
        filterBox={
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <OrderStatusBadge status={order.status} />
            <PaymentStatus status={order.money.paymentStatus} />
            <span className="text-muted-foreground-strong">
              ช่องทาง {CHANNEL_TEXT[order.channel]} · สั่งเมื่อ {formatThaiDateTime(order.createdAt)}
            </span>
          </div>
        }
      />

      <div className="space-y-4">
        {notice}
        <OrderAllergies order={order} />
        <OrderProgress order={order} />

        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="min-w-0 space-y-4 lg:col-span-2">
            <OrderItems order={order} onImageError={onImageError} />
            <OrderMoney order={order} />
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
