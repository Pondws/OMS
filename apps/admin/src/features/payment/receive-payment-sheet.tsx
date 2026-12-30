"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { useFocusInvalid } from "@/hooks/use-focus-invalid"
import { formatBaht } from "@/lib/format-money"
import { isMoney, toSatang } from "@/lib/satang"

import { PaymentSheet } from "./payment-sheet"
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
import type { PaymentAttempt } from "./use-payment-attempt"
import { useSlipUpload } from "./use-slip-upload"

type Props = {
  attempt: PaymentAttempt<PaymentType.ReceiveBody>
  orderId: string
  orderName: string
  money: PaymentType.OrderMoney
}

/** ใช้ requestId เป็น `key` เงินก้อนใหม่จึงได้ฟอร์มเปล่า ส่วนก้อนที่ยังไม่รู้ผลได้ค่าเดิม */
export function ReceivePaymentSheet({ attempt, orderId, orderName, money }: Props) {
  const limits: ReceiptLimits = {
    receivable: money.receivable,
    depositShortfall: money.depositShortfall,
    canReceiveLess: money.actions.includes("RECEIVE_BELOW_DEPOSIT"),
  }
  const [initialAmount] = useState(() => suggestReceiptAmount(limits))
  const [values, setValues] = useState<ReceiptValues>(() => ({
    method: "",
    amount: initialAmount,
    slip: null,
    reason: "",
  }))
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const { ref, focusInvalid } = useFocusInvalid<HTMLDivElement>()
  const change = (next: Partial<ReceiptValues>) => setValues((current) => ({ ...current, ...next }))
  const slipUpload = useSlipUpload((slip) => change({ slip }))
  const { requestId, isSending, error } = attempt
  const isUnknown = attempt.unknownBody !== null
  const isLocked = isSending || isUnknown
  const errors = checkReceipt(values, limits)
  const hasDeposit = toSatang(limits.depositShortfall) > BigInt(0)

  const submit = () => {
    setHasSubmitted(true)
    if (Object.keys(errors).length > 0) return focusInvalid()
    attempt.send({ requestId, orderId, ...toReceiptBody(values, limits) })
  }

  return (
    <PaymentSheet
      open={attempt.isOpen}
      title={`รับเงิน${orderName}`}
      submitText={isMoney(values.amount) ? `บันทึกรับเงิน ${formatBaht(values.amount)}` : "บันทึกรับเงิน"}
      isSending={isSending}
      isUploading={slipUpload.isPending}
      isDirty={
        !isUnknown &&
        (values.amount !== initialAmount || values.slip !== null || values.reason !== "")
      }
      error={isUnknown ? undefined : error}
      notice={
        isUnknown && (
          <UnknownPaymentNotice isSending={isSending} error={error} onResend={attempt.resend} />
        )
      }
      onSubmit={submit}
      onClose={attempt.close}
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
