"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { ChoiceGroup } from "@/components/shared/choice-group"
import { SignedImages } from "@/components/shared/signed-images"
import { Input } from "@/components/ui/input"
import { useFocusInvalid } from "@/hooks/use-focus-invalid"
import { formatBaht } from "@/lib/format-money"
import { handleError } from "@/lib/handle-error"
import { isMoney } from "@/lib/satang"

import { PaymentSheet } from "./payment-sheet"
import { MAX_REASON_LENGTH, REASON_HINT } from "./payment.const"
import { paymentMutations } from "./payment.queries"
import { checkAmount, checkReason, compareWithSlip } from "./payment.rules"
import type { PaymentType } from "./payment.types"

type Props = {
  open: boolean
  payment: Pick<PaymentType.Payment, "id" | "amount" | "slip" | "actions">
  orderName: string
  outstanding: string
  /** ลิงก์สลิปหมดอายุ */
  onImageError?: () => void
  onClose: () => void
  /** ใส่เมื่อปุ่มที่เปิดกล่องอาจหายไปหลังตรวจ */
  getReturnFocus?: () => HTMLElement | null
}

export function CheckSlipSheet({
  open,
  payment,
  orderName,
  outstanding,
  onImageError,
  onClose,
  getReturnFocus,
}: Props) {
  const [result, setResult] = useState<"CONFIRM" | "REJECT">("CONFIRM")
  const [amount, setAmount] = useState(payment.amount)
  const [reason, setReason] = useState("")
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const { ref, focusInvalid } = useFocusInvalid<HTMLDivElement>()
  const mutations = paymentMutations(useQueryClient())
  const confirm = useMutation(mutations.confirm)
  const reject = useMutation(mutations.reject)

  const isConfirming = result === "CONFIRM"
  const isDone = confirm.isSuccess || reject.isSuccess
  const isSending = confirm.isPending || reject.isPending || isDone
  // คนอื่นตรวจไปแล้ว หรือครั้งก่อนที่ไม่ได้รับคำตอบสำเร็จไปแล้ว
  const isGone = !isDone && !payment.actions.includes("CONFIRM")
  const failure = isConfirming ? confirm.error : reject.error
  const problem = isConfirming ? checkAmount(amount) : checkReason(reason)
  const error = hasSubmitted ? problem : undefined
  const { isDifferent, excess } = compareWithSlip(amount, { recorded: payment.amount, outstanding })

  const submit = () => {
    setHasSubmitted(true)
    if (problem) return focusInvalid()
    if (isConfirming) {
      confirm.mutate(
        { id: payment.id, amount: amount.trim() },
        {
          onSuccess: (saved) => {
            toast.success(`ยืนยันเงินโอน ${formatBaht(saved.amount)} แล้ว`)
            onClose()
          },
        },
      )
    } else {
      reject.mutate(
        { id: payment.id, reason },
        {
          onSuccess: () => {
            toast.success("บันทึกว่าสลิปไม่ผ่านแล้ว")
            onClose()
          },
        },
      )
    }
  }

  const confirmText = isMoney(amount) ? `ยืนยันยอด ${formatBaht(amount)}` : "ยืนยันยอด"

  return (
    <PaymentSheet
      open={open}
      title={`ตรวจสลิป${orderName}`}
      description="ดูยอดเงินเข้าในบัญชีของร้านด้วย ไม่ใช่ดูจากรูปสลิปอย่างเดียว"
      submitText={isConfirming ? confirmText : "บันทึกว่าไม่ผ่าน"}
      submitVariant={isConfirming ? "default" : "destructive"}
      isSending={isSending}
      isDirty={!isGone && (amount !== payment.amount || reason !== "")}
      isSubmitDisabled={isGone}
      error={failure ? handleError(failure) : undefined}
      onSubmit={submit}
      onClose={onClose}
      getReturnFocus={getReturnFocus}
    >
      <div ref={ref} className="space-y-4">
        {isGone && (
          <p role="status" className="rounded-md bg-muted p-3 text-sm">
            รายการนี้ตรวจไปแล้ว ปิดกล่องเพื่อดูผลล่าสุด
          </p>
        )}
        {payment.slip && (
          <SignedImages
            label="สลิป"
            images={[{ path: payment.id, ...payment.slip }]}
            thumbClassName="h-80 w-auto max-w-full object-contain"
            onError={onImageError}
          />
        )}
        <dl className="grid grid-cols-2 gap-3 rounded-md bg-muted p-3 text-sm tabular-nums">
          <div>
            <dt>ยอดที่บันทึกไว้</dt>
            <dd className="text-lg font-semibold">{formatBaht(payment.amount)}</dd>
          </div>
          <div>
            <dt>ยอดค้างของออเดอร์</dt>
            <dd className="text-lg font-semibold">{formatBaht(outstanding)}</dd>
          </div>
        </dl>
        <ChoiceGroup
          legend="ผลการตรวจ"
          choices={[
            { value: "CONFIRM", label: "เงินเข้าแล้ว" },
            { value: "REJECT", label: "ไม่ผ่าน", hint: "ไม่นับเป็นเงินที่รับ" },
          ]}
          value={result}
          disabled={isSending || isGone}
          onChange={(next) => {
            setResult(next)
            setHasSubmitted(false)
          }}
        />
        {isConfirming ? (
          <div className="space-y-2">
            <Input
              label="ยอดที่ได้รับจริง (บาท)"
              moneyOnly
              autoComplete="off"
              value={amount}
              readOnly={isSending || isGone}
              error={!!error}
              helperText={error}
              onChange={(event) => setAmount(event.target.value)}
            />
            <div aria-live="polite" className="space-y-1 text-sm text-warning">
              {isDifferent && <p>ไม่ตรงกับยอดที่บันทึกไว้ ระบบจะใช้ยอดนี้ และเก็บยอดเดิมในประวัติ</p>}
              {excess && <p>เกินยอดค้าง {formatBaht(excess)} ออเดอร์จะแสดงว่าต้องคืนส่วนที่เกิน</p>}
            </div>
          </div>
        ) : (
          <Input
            label="เหตุผลที่ไม่ผ่าน"
            maxLength={MAX_REASON_LENGTH}
            autoComplete="off"
            value={reason}
            readOnly={isSending || isGone}
            error={!!error}
            helperText={error ?? REASON_HINT}
            onChange={(event) => setReason(event.target.value)}
          />
        )}
      </div>
    </PaymentSheet>
  )
}
