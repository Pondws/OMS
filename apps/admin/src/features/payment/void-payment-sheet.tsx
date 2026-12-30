"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { Input } from "@/components/ui/input"
import { useFocusInvalid } from "@/hooks/use-focus-invalid"
import { formatBaht } from "@/lib/format-money"
import { handleError } from "@/lib/handle-error"

import { PaymentSheet } from "./payment-sheet"
import { MAX_REASON_LENGTH, METHOD_TEXT, REASON_HINT } from "./payment.const"
import { paymentMutations } from "./payment.queries"
import { checkReason } from "./payment.rules"
import type { PaymentType } from "./payment.types"

type Props = {
  open: boolean
  payment: PaymentType.Payment
  onClose: () => void
}

export function VoidPaymentSheet({ open, payment, onClose }: Props) {
  const [reason, setReason] = useState("")
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const { ref, focusInvalid } = useFocusInvalid<HTMLDivElement>()
  const { mutate, isPending, isSuccess, error } = useMutation(
    paymentMutations(useQueryClient()).void,
  )
  const isSending = isPending || isSuccess
  const isGone = !isSuccess && !payment.actions.includes("VOID")
  const problem = checkReason(reason)
  const reasonError = hasSubmitted ? problem : undefined
  const kindText = payment.kind === "REFUND" ? "คืนเงิน" : "รับเงิน"

  const submit = () => {
    setHasSubmitted(true)
    if (problem) return focusInvalid()
    mutate(
      { id: payment.id, reason },
      {
        onSuccess: () => {
          toast.success(`ยกเลิกรายการ${kindText} ${formatBaht(payment.amount)} แล้ว`)
          onClose()
        },
      },
    )
  }

  return (
    <PaymentSheet
      open={open}
      title="ยกเลิกรายการที่บันทึกผิด"
      description="รายการจะยังแสดงอยู่แต่ไม่นับยอด ย้อนกลับไม่ได้ ถ้าต้องแก้ยอดให้ยกเลิกแล้วบันทึกใหม่"
      submitText={`ยกเลิกรายการ${kindText} ${formatBaht(payment.amount)}`}
      submitVariant="destructive"
      isSending={isSending}
      isDirty={!isGone && reason !== ""}
      isSubmitDisabled={isGone}
      error={error ? handleError(error) : undefined}
      onSubmit={submit}
      onClose={onClose}
    >
      <div ref={ref} className="space-y-4">
        {isGone && (
          <p role="status" className="rounded-md bg-muted p-3 text-sm">
            ยกเลิกรายการนี้ไม่ได้แล้ว ปิดกล่องเพื่อดูข้อมูลล่าสุด
          </p>
        )}
        <p className="rounded-md bg-muted p-3 text-sm">
          {kindText} · {METHOD_TEXT[payment.method]} ·{" "}
          <span className="font-semibold tabular-nums">{formatBaht(payment.amount)}</span>
        </p>
        {payment.kind === "RECEIPT" && (
          <p className="text-sm">ใช้เมื่อบันทึกผิดเท่านั้น ถ้าจ่ายเงินคืนลูกค้า ให้ใช้ปุ่มคืนเงิน</p>
        )}
        <Input
          label="เหตุผลที่ยกเลิกรายการ"
          maxLength={MAX_REASON_LENGTH}
          autoComplete="off"
          value={reason}
          readOnly={isSending || isGone}
          error={!!reasonError}
          helperText={reasonError ?? REASON_HINT}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
    </PaymentSheet>
  )
}
