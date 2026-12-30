"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { TriangleAlert } from "lucide-react"
import { toast } from "sonner"

import { Input } from "@/components/ui/input"
import { useFocusInvalid } from "@/hooks/use-focus-invalid"
import { formatBaht } from "@/lib/format-money"
import { handleError } from "@/lib/handle-error"
import { isMoney } from "@/lib/satang"

import { MethodChoice } from "./method-choice"
import { PaymentSheet } from "./payment-sheet"
import { REASON_HINT } from "./payment.const"
import { paymentMutations } from "./payment.queries"
import { checkRefund, suggestRefundAmount, type RefundValues } from "./payment.rules"
import type { PaymentType } from "./payment.types"
import { UnknownPaymentNotice } from "./unknown-payment-notice"
import { useSendOnce } from "./use-send-once"

type Props = {
  open: boolean
  orderId: string
  orderName: string
  money: PaymentType.OrderMoney
  onClose: () => void
}

/** ต้องได้ `key` ใหม่ทุกครั้งที่เปิด เพราะ requestId ใช้ได้กับเงินก้อนเดียว */
export function RefundSheet({ open, orderId, orderName, money, onClose }: Props) {
  const [values, setValues] = useState<RefundValues>(() => ({
    method: "",
    amount: suggestRefundAmount(money),
    reason: "",
  }))
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const { ref, focusInvalid } = useFocusInvalid<HTMLDivElement>()
  const change = (next: Partial<RefundValues>) => setValues((current) => ({ ...current, ...next }))
  const { requestId, send, resend, isUnknown, isSending, refusal } = useSendOnce(
    paymentMutations(useQueryClient()).refund,
    ({ amount }) => {
      toast.success(`บันทึกคืนเงิน ${formatBaht(amount)} แล้ว`)
      onClose()
    },
  )
  const isLocked = isSending || isUnknown
  const problems = checkRefund(values, money.netReceived)
  const errors = hasSubmitted && !isLocked ? problems : {}

  const submit = () => {
    setHasSubmitted(true)
    if (!values.method || Object.keys(problems).length > 0) return focusInvalid()
    const { method, amount, reason } = values
    send({ requestId, orderId, method, amount: amount.trim(), reason })
  }

  return (
    <PaymentSheet
      open={open}
      title={`คืนเงิน${orderName}`}
      submitText={isMoney(values.amount) ? `บันทึกคืนเงิน ${formatBaht(values.amount)}` : "บันทึกคืนเงิน"}
      isSending={isSending}
      error={refusal ? handleError(refusal) : undefined}
      notice={isUnknown && <UnknownPaymentNotice isSending={isSending} onResend={resend} />}
      onSubmit={submit}
      onClose={onClose}
    >
      <div ref={ref} className="space-y-4">
        <div className="flex gap-3 rounded-md border border-warning bg-warning-soft p-4 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          <div className="space-y-1">
            <p className="font-semibold text-warning">ระบบไม่ได้โอนเงินให้ลูกค้า</p>
            <p>กล่องนี้บันทึกว่าคืนเงินแล้วเท่านั้น ต้องโอนหรือจ่ายเงินสดให้ลูกค้าเองนอกระบบ</p>
          </div>
        </div>
        <p className="text-sm">
          คืนได้ไม่เกิน <span className="font-semibold">{formatBaht(money.netReceived)}</span>
        </p>
        <MethodChoice
          legend="คืนเงินด้วย"
          value={values.method}
          error={errors.method}
          disabled={isLocked}
          onChange={(method) => change({ method })}
        />
        <Input
          label="จำนวนเงินที่คืน (บาท)"
          inputMode="decimal"
          autoComplete="off"
          value={values.amount}
          readOnly={isLocked}
          error={!!errors.amount}
          helperText={errors.amount}
          onChange={(event) => change({ amount: event.target.value })}
        />
        <Input
          label="เหตุผลที่คืนเงิน"
          autoComplete="off"
          value={values.reason}
          readOnly={isLocked}
          error={!!errors.reason}
          helperText={errors.reason ?? REASON_HINT}
          onChange={(event) => change({ reason: event.target.value })}
        />
      </div>
    </PaymentSheet>
  )
}
