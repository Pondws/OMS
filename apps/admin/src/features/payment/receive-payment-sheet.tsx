"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useFocusInvalid } from "@/hooks/use-focus-invalid"
import { formatBaht } from "@/lib/format-money"
import { handleError } from "@/lib/handle-error"
import { isMoney, toSatang } from "@/lib/satang"

import { PaymentSheet } from "./payment-sheet"
import { paymentMutations } from "./payment.queries"
import {
  checkReceipt,
  suggestReceiptAmount,
  toReceiptBody,
  type ReceiptLimits,
  type ReceiptValues,
} from "./payment.rules"
import type { PaymentType } from "./payment.types"
import { ReceiptFields } from "./receipt-fields"
import { UnknownPaymentNotice } from "./unknown-payment-notice"
import { useSendOnce } from "./use-send-once"
import { useSlipUpload } from "./use-slip-upload"

type Props = {
  open: boolean
  orderId: string
  orderName: string
  money: PaymentType.OrderMoney
  onClose: () => void
}

/** ต้องได้ `key` ใหม่ทุกครั้งที่เปิด เพราะ requestId ใช้ได้กับเงินก้อนเดียว */
export function ReceivePaymentSheet({ open, orderId, orderName, money, onClose }: Props) {
  const limits: ReceiptLimits = {
    receivable: money.receivable,
    depositShortfall: money.depositShortfall,
    canReceiveLess: money.actions.includes("RECEIVE_BELOW_DEPOSIT"),
  }
  const [values, setValues] = useState<ReceiptValues>(() => ({
    method: "",
    amount: suggestReceiptAmount(limits),
    slip: null,
    reason: "",
  }))
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const { ref, focusInvalid } = useFocusInvalid<HTMLDivElement>()
  const change = (next: Partial<ReceiptValues>) => setValues((current) => ({ ...current, ...next }))
  const slipUpload = useSlipUpload((slip) => change({ slip }))
  const { requestId, send, resend, isUnknown, isSending, refusal } = useSendOnce(
    paymentMutations(useQueryClient()).receive,
    ({ amount, status }) => {
      toast.success(
        status === "PENDING"
          ? `บันทึกเงินโอน ${formatBaht(amount)} แล้ว รอตรวจสลิป`
          : `รับเงิน ${formatBaht(amount)} แล้ว`,
      )
      onClose()
    },
  )
  const isLocked = isSending || isUnknown
  const errors = checkReceipt(values, limits)
  const hasDeposit = toSatang(limits.depositShortfall) > BigInt(0)

  const submit = () => {
    setHasSubmitted(true)
    if (Object.keys(errors).length > 0) return focusInvalid()
    send({ requestId, orderId, ...toReceiptBody(values, limits) })
  }

  return (
    <PaymentSheet
      open={open}
      title={`รับเงิน${orderName}`}
      submitText={isMoney(values.amount) ? `บันทึกรับเงิน ${formatBaht(values.amount)}` : "บันทึกรับเงิน"}
      isSending={isSending}
      isSubmitDisabled={slipUpload.isPending}
      error={refusal ? handleError(refusal) : undefined}
      notice={isUnknown && <UnknownPaymentNotice isSending={isSending} onResend={resend} />}
      onSubmit={submit}
      onClose={onClose}
    >
      <div ref={ref} className="space-y-4">
        <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
          <p>
            รับได้อีก <span className="font-semibold">{formatBaht(limits.receivable)}</span>
            {toSatang(money.pendingAmount) > BigInt(0) &&
              ` ไม่รวมที่รอตรวจสลิป ${formatBaht(money.pendingAmount)}`}
          </p>
          <div className="flex flex-wrap gap-2">
            {hasDeposit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isLocked}
                onClick={() => change({ amount: limits.depositShortfall })}
              >
                มัดจำ {formatBaht(limits.depositShortfall)}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLocked}
              onClick={() => change({ amount: limits.receivable })}
            >
              ทั้งหมด {formatBaht(limits.receivable)}
            </Button>
          </div>
        </div>
        <ReceiptFields
          values={values}
          limits={limits}
          errors={hasSubmitted && !isLocked ? errors : {}}
          slipUpload={slipUpload}
          disabled={isLocked}
          onChange={change}
        />
      </div>
    </PaymentSheet>
  )
}
