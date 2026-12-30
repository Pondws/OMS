import type { ReactNode } from "react"

import { CardBody } from "@/components/shared/card-body"
import { formatBaht } from "@/lib/format-money"
import { cn } from "@/lib/utils"

import { getDepositAdvice } from "./order.display"
import type { OrderType } from "./order.types"
import { PaymentStatus } from "./payment-status"

const isPositive = (amount: string) => Number(amount) > 0

type RowProps = {
  label: ReactNode
  children: ReactNode
  className?: string
}

export function MoneyRow({ label, children, className }: RowProps) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4", className)}>
      <dt className="min-w-0 wrap-anywhere">{label}</dt>
      <dd className="shrink-0 tabular-nums">{children}</dd>
    </div>
  )
}

/** สถานะไม่ย้อนกลับเองเมื่อยอดรวมเพิ่ม จึงต้องบอกให้เก็บเงินเพิ่ม */
export function DepositMissingNotice({ money }: { money: OrderType.Money }) {
  if (!isPositive(money.depositMissing)) return null
  return (
    <div className="rounded-md border border-warning bg-warning-soft p-3 text-sm">
      <p className="font-semibold text-warning">
        มัดจำยังไม่ครบ ขาดอีก {formatBaht(money.depositMissing)}
      </p>
      <p>ยอดรวมตอนนี้ต้องมัดจำอย่างน้อย {formatBaht(money.depositRequired)}</p>
      <p>{getDepositAdvice(money)}</p>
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
        <MoneyRow label="รวมรายการ">{formatBaht(money.itemsTotal)}</MoneyRow>
        {isPositive(money.discount) && (
          <MoneyRow label={money.discountReason ? `ส่วนลด (${money.discountReason})` : "ส่วนลด"}>
            −{formatBaht(money.discount)}
          </MoneyRow>
        )}
        {fulfillment === "DELIVERY" && (
          <MoneyRow label="ค่าส่ง">{formatBaht(money.deliveryFee)}</MoneyRow>
        )}
        <MoneyRow label="ยอดรวม" className="border-t pt-2 text-lg font-semibold">
          {formatBaht(money.total)}
        </MoneyRow>
        {status !== "CANCELLED" && isPositive(money.depositRequired) && (
          <MoneyRow label="มัดจำขั้นต่ำ" className="text-muted-foreground-strong">
            {formatBaht(money.depositRequired)}
          </MoneyRow>
        )}
        <MoneyRow label="รับแล้ว">{formatBaht(money.netReceived)}</MoneyRow>
        {isPositive(money.pendingAmount) && (
          <MoneyRow label="รอตรวจสลิป (ยังไม่นับ)" className="text-muted-foreground-strong">
            {formatBaht(money.pendingAmount)}
          </MoneyRow>
        )}
        {isPositive(money.outstanding) && (
          <MoneyRow label="ค้างชำระ" className="text-base font-semibold text-warning">
            {formatBaht(money.outstanding)}
          </MoneyRow>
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
