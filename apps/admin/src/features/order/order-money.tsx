import type { ReactNode } from "react"

import { CardBody } from "@/components/shared/card-body"
import { formatBaht } from "@/lib/format-money"
import { cn } from "@/lib/utils"

import type { OrderType } from "./order.types"
import { PaymentStatus } from "./payment-status"

const isPositive = (amount: string) => Number(amount) > 0

type RowProps = {
  label: ReactNode
  children: ReactNode
  className?: string
}

function Row({ label, children, className }: RowProps) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4", className)}>
      <dt className="min-w-0 wrap-anywhere">{label}</dt>
      <dd className="shrink-0 tabular-nums">{children}</dd>
    </div>
  )
}

export function OrderMoney({
  order,
}: {
  order: Pick<OrderType.Detail, "money" | "status" | "fulfillment">
}) {
  const { money, status, fulfillment } = order

  return (
    <CardBody title="ยอดเงิน" action={<PaymentStatus status={money.paymentStatus} />}>
      <dl className="space-y-2 text-sm">
        <Row label="รวมรายการ">{formatBaht(money.itemsTotal)}</Row>
        {isPositive(money.discount) && (
          <Row label={money.discountReason ? `ส่วนลด (${money.discountReason})` : "ส่วนลด"}>
            −{formatBaht(money.discount)}
          </Row>
        )}
        {fulfillment === "DELIVERY" && <Row label="ค่าส่ง">{formatBaht(money.deliveryFee)}</Row>}
        <Row label="ยอดรวม" className="border-t pt-2 text-lg font-semibold">
          {formatBaht(money.total)}
        </Row>
        {status !== "CANCELLED" && isPositive(money.depositRequired) && (
          <Row label="มัดจำขั้นต่ำ" className="text-muted-foreground-strong">
            {formatBaht(money.depositRequired)}
          </Row>
        )}
        <Row label="รับแล้ว">{formatBaht(money.netReceived)}</Row>
        {isPositive(money.outstanding) && (
          <Row label="ค้างชำระ" className="text-base font-semibold text-warning">
            {formatBaht(money.outstanding)}
          </Row>
        )}
      </dl>
      {isPositive(money.amountToReturn) && (
        <p className="mt-3 rounded-md bg-warning-soft px-3 py-2 text-base font-semibold text-warning">
          ต้องคืน {formatBaht(money.amountToReturn)}
        </p>
      )}
    </CardBody>
  )
}
