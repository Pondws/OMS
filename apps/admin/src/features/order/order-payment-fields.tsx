"use client"

import { ChoiceGroup } from "@/components/shared/choice-group"
import {
  checkReceipt,
  ReceiptFields,
  type ReceiptValues,
  type SlipUpload,
} from "@/features/payment"
import { formatBaht } from "@/lib/format-money"
import { satangToText, toSatang } from "@/lib/satang"

import { getDepositRequired, getFormReceipt, RECEIPT_FIELDS } from "./order-form.payment"
import { getOrderSummary } from "./order-form.summary"
import type { OrderStepProps } from "./order-form.types"
import type { OrderFormValues } from "./order-form.values"

type Props = Pick<OrderStepProps, "form" | "values"> & {
  slipUpload: SlipUpload
  canReceiveLess: boolean
  isLocked: boolean
}

export function OrderPaymentFields({ form, values, slipUpload, canReceiveLess, isLocked }: Props) {
  const { errors } = form.formState
  const total = getOrderSummary(values).total
  const receipt = getFormReceipt(values, canReceiveLess)
  const deposit = getDepositRequired(total ?? "0")
  const hasDeposit = toSatang(deposit) > BigInt(0)

  const change = (next: Partial<OrderFormValues>) => {
    for (const [field, value] of Object.entries(next)) {
      form.setValue(field as keyof OrderFormValues, value)
    }
    // ข้อความเดิมอาจไม่จริงแล้ว เช่น เปลี่ยนเป็นเงินสดไม่ต้องมีสลิป ส่วนช่องที่ยังไม่เคยเตือนไม่ต้องรีบบอก
    const shown = [...Object.values(RECEIPT_FIELDS), "paymentChoice" as const].filter(
      (field) => form.getFieldState(field).error,
    )
    if (shown.length > 0) void form.trigger(shown)
  }

  const remaining =
    receipt && Object.keys(checkReceipt(receipt.receipt, receipt.limits)).length === 0
      ? satangToText(toSatang(receipt.limits.receivable) - toSatang(receipt.receipt.amount))
      : null

  return (
    <section aria-label="การชำระเงิน" className="space-y-4 border-t pt-4">
      <ChoiceGroup
        legend="การชำระเงิน"
        choices={[
          {
            value: "DEPOSIT",
            label: "มัดจำ",
            hint: hasDeposit ? `ขั้นต่ำ ${formatBaht(deposit)}` : "ไม่บังคับสำหรับยอดนี้",
          },
          { value: "FULL", label: "เต็มจำนวน", hint: total ? formatBaht(total) : undefined },
          { value: "NONE", label: "ยังไม่ชำระ", hint: "รับเงินทีหลังในหน้าออเดอร์" },
        ]}
        value={values.paymentChoice}
        error={errors.paymentChoice?.message}
        disabled={isLocked}
        onChange={(paymentChoice) => change({ paymentChoice })}
      />
      {receipt && (
        <>
          <ReceiptFields
            values={receipt.receipt}
            limits={receipt.limits}
            errors={{
              method: errors.paymentMethod?.message,
              amount: errors.depositAmount?.message,
              slip: errors.paymentSlip?.message,
              reason: errors.paymentReason?.message,
            }}
            slipUpload={slipUpload}
            disabled={isLocked}
            hasFixedAmount={values.paymentChoice === "FULL"}
            onChange={(next) =>
              change(
                Object.fromEntries(
                  Object.entries(next).map(([field, value]) => [
                    RECEIPT_FIELDS[field as keyof ReceiptValues],
                    value,
                  ]),
                ),
              )
            }
          />
          {remaining && (
            <p aria-live="polite" className="rounded-md bg-muted p-3 text-sm tabular-nums">
              รับตอนนี้ <span className="font-semibold">{formatBaht(receipt.receipt.amount)}</span>{" "}
              {toSatang(remaining) > BigInt(0) ? `เหลือค้าง ${formatBaht(remaining)}` : "ครบแล้ว"}
              {receipt.receipt.method === "TRANSFER" && " นับเป็นเงินที่รับแล้วหลังตรวจสลิป"}
            </p>
          )}
        </>
      )}
    </section>
  )
}
