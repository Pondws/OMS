import { SignedImages } from "@/components/shared/signed-images"
import { Button } from "@/components/ui/button"
import { formatThaiDateTime } from "@/lib/day"
import { formatBaht } from "@/lib/format-money"
import { cn } from "@/lib/utils"

import { PaymentStatusBadge } from "./payment-status-badge"
import { METHOD_TEXT } from "./payment.const"
import type { PaymentType } from "./payment.types"

const nameOf = (user: PaymentType.Payment["createdBy"]) => user?.name ?? "ไม่พบบัญชีผู้ทำ"

type ItemProps = {
  payment: PaymentType.Payment
  onCheck: () => void
  onVoid: () => void
  onImageError: () => void
}

function PaymentItem({ payment, onCheck, onVoid, onImageError }: ItemProps) {
  const isRefund = payment.kind === "REFUND"
  const isCounted = payment.status === "CONFIRMED"
  const amount = formatBaht(payment.amount)

  return (
    <li className="space-y-3 py-4 text-sm first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1 wrap-anywhere">
          <p className="font-semibold">
            {isRefund ? "คืนเงิน" : "รับเงิน"} · {METHOD_TEXT[payment.method]}
          </p>
          <p className="text-muted-foreground-strong">
            {nameOf(payment.createdBy)} · {formatThaiDateTime(payment.createdAt)}
          </p>
          {payment.checkedAt && (
            <p className="text-muted-foreground-strong">
              ตรวจโดย {nameOf(payment.checkedBy)} · {formatThaiDateTime(payment.checkedAt)}
            </p>
          )}
          {payment.reason && <p>เหตุผล: {payment.reason}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <p
            className={cn(
              "text-base font-semibold tabular-nums",
              !isCounted && "text-muted-foreground-strong",
              (payment.status === "REJECTED" || payment.status === "VOIDED") && "line-through",
            )}
          >
            {isRefund && "−"}
            {amount}
          </p>
          <PaymentStatusBadge status={payment.status} />
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        {payment.slip && (
          <SignedImages
            label="สลิป"
            images={[{ path: payment.id, ...payment.slip }]}
            onError={onImageError}
          />
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          {payment.actions.includes("VOID") && (
            <Button variant="ghost" size="sm" aria-label={`ยกเลิกรายการ ${amount}`} onClick={onVoid}>
              ยกเลิกรายการ
            </Button>
          )}
          {payment.actions.includes("CONFIRM") && (
            <Button size="sm" aria-label={`ตรวจสลิป ${amount}`} onClick={onCheck}>
              ตรวจสลิป
            </Button>
          )}
        </div>
      </div>
    </li>
  )
}

type Props = {
  /** ใหม่สุดก่อน */
  payments: PaymentType.Payment[]
  onCheck: (payment: PaymentType.Payment) => void
  onVoid: (payment: PaymentType.Payment) => void
  onImageError: () => void
}

export function PaymentList({ payments, onCheck, onVoid, onImageError }: Props) {
  return (
    <ul className="divide-y">
      {payments.map((payment) => (
        <PaymentItem
          key={payment.id}
          payment={payment}
          onCheck={() => onCheck(payment)}
          onVoid={() => onVoid(payment)}
          onImageError={onImageError}
        />
      ))}
    </ul>
  )
}
