"use client"

import { useState } from "react"
import { TriangleAlert } from "lucide-react"

import { Input } from "@/components/ui/input"
import { useFocusInvalid } from "@/hooks/use-focus-invalid"
import { formatBaht } from "@/lib/format-money"
import { isMoney } from "@/lib/satang"

import { MethodChoice } from "./method-choice"
import { PaymentSheet } from "./payment-sheet"
import { MAX_REASON_LENGTH, REASON_HINT } from "./payment.const"
import { checkRefund, suggestRefundAmount, type RefundValues } from "./payment.rules"
import type { PaymentType } from "./payment.types"
import { UnknownPaymentNotice } from "./unknown-payment-notice"
import type { PaymentAttempt } from "./use-payment-attempt"

type Props = {
  attempt: PaymentAttempt<PaymentType.RefundBody>
  orderId: string
  orderName: string
  money: PaymentType.OrderMoney
  /** ออเดอร์สำเร็จแล้ว เงินที่คืนจึงไม่กลับไปเป็นยอดค้าง */
  isCompleted: boolean
}

/** ใช้ requestId เป็น `key` เงินก้อนใหม่จึงได้ฟอร์มเปล่า ส่วนก้อนที่ยังไม่รู้ผลได้ค่าเดิม */
export function RefundSheet({ attempt, orderId, orderName, money, isCompleted }: Props) {
  const [initialAmount] = useState(() => suggestRefundAmount(money))
  const [values, setValues] = useState<RefundValues>(() => ({
    method: "",
    amount: initialAmount,
    reason: "",
  }))
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const { ref, focusInvalid } = useFocusInvalid<HTMLDivElement>()
  const change = (next: Partial<RefundValues>) => setValues((current) => ({ ...current, ...next }))
  const { requestId, isSending, error } = attempt
  const isUnknown = attempt.unknownBody !== null
  const isLocked = isSending || isUnknown
  const problems = checkRefund(values, money.netReceived)
  const errors = hasSubmitted && !isLocked ? problems : {}

  const submit = () => {
    setHasSubmitted(true)
    if (!values.method || Object.keys(problems).length > 0) return focusInvalid()
    const { method, amount, reason } = values
    attempt.send({ requestId, orderId, method, amount: amount.trim(), reason })
  }

  return (
    <PaymentSheet
      open={attempt.isOpen}
      title={`คืนเงิน${orderName}`}
      submitText={isMoney(values.amount) ? `บันทึกคืนเงิน ${formatBaht(values.amount)}` : "บันทึกคืนเงิน"}
      isSending={isSending}
      isDirty={!isUnknown && (values.amount !== initialAmount || values.reason !== "")}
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
        <div className="flex gap-3 rounded-md border border-warning bg-warning-soft p-4 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          <div className="space-y-1">
            <p className="font-semibold text-warning">ระบบไม่ได้โอนเงินให้ลูกค้า</p>
            <p>กล่องนี้บันทึกว่าคืนเงินแล้วเท่านั้น ต้องโอนหรือจ่ายเงินสดให้ลูกค้าเองนอกระบบ</p>
          </div>
        </div>
        {isCompleted && (
          <p className="rounded-md bg-muted p-3 text-sm">
            ออเดอร์นี้สำเร็จแล้ว เงินที่คืนจะไม่กลับมาเป็นยอดค้างชำระ ถ้าบันทึกรับเงินผิด ให้กด &quot;ยกเลิกรายการ&quot;
            ที่รายการรับเงินนั้นแทน
          </p>
        )}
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
          moneyOnly
          autoComplete="off"
          value={values.amount}
          readOnly={isLocked}
          error={!!errors.amount}
          helperText={errors.amount}
          onChange={(event) => change({ amount: event.target.value })}
        />
        <Input
          label="เหตุผลที่คืนเงิน"
          maxLength={MAX_REASON_LENGTH}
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
