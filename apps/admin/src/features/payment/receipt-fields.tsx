import { FieldMessage } from "@/components/shared/field-message"
import { ImageUpload } from "@/components/shared/image-upload"
import { Input } from "@/components/ui/input"
import { MAX_IMAGE_MB } from "@/lib/upload-image-api"

import { MethodChoice } from "./method-choice"
import { MAX_REASON_LENGTH, REASON_HINT } from "./payment.const"
import {
  isBelowDeposit,
  type FieldErrors,
  type ReceiptLimits,
  type ReceiptValues,
} from "./payment.rules"
import type { SlipUpload } from "./use-slip-upload"

type Props = {
  values: ReceiptValues
  limits: ReceiptLimits
  errors: FieldErrors<ReceiptValues>
  slipUpload: SlipUpload
  disabled: boolean
  /** ยอดถูกกำหนดจากที่อื่นแล้ว แสดงเฉพาะข้อความเมื่อยอดใช้ไม่ได้ */
  hasFixedAmount?: boolean
  onChange: (change: Partial<ReceiptValues>) => void
}

export function ReceiptFields({
  values,
  limits,
  errors,
  slipUpload,
  disabled,
  hasFixedAmount = false,
  onChange,
}: Props) {
  const slipError = slipUpload.error ?? errors.slip

  return (
    <div className="space-y-4">
      <MethodChoice
        legend="รับเงินด้วย"
        value={values.method}
        hints={{ CASH: "นับเป็นเงินที่รับแล้วทันที", TRANSFER: "แนบสลิป แล้วรอตรวจ" }}
        error={errors.method}
        disabled={disabled}
        onChange={(method) => onChange({ method })}
      />

      {hasFixedAmount ? (
        <FieldMessage message={errors.amount} />
      ) : (
        <Input
          label="จำนวนเงินที่รับ (บาท)"
          moneyOnly
          autoComplete="off"
          value={values.amount}
          readOnly={disabled}
          error={!!errors.amount}
          helperText={errors.amount}
          onChange={(event) => onChange({ amount: event.target.value })}
        />
      )}

      {limits.canReceiveLess && isBelowDeposit(values.amount, limits) && (
        <Input
          label="เหตุผลที่รับน้อยกว่ามัดจำขั้นต่ำ"
          maxLength={MAX_REASON_LENGTH}
          autoComplete="off"
          value={values.reason}
          readOnly={disabled}
          error={!!errors.reason}
          helperText={errors.reason ?? REASON_HINT}
          onChange={(event) => onChange({ reason: event.target.value })}
        />
      )}

      {values.method === "TRANSFER" && (
        <div>
          <ImageUpload
            label="สลิปโอนเงิน"
            value={values.slip ? [{ url: values.slip.url, alt: "สลิปที่แนบ" }] : []}
            uploading={slipUpload.isPending}
            disabled={disabled}
            hint={`ไม่เกิน ${MAX_IMAGE_MB} MB`}
            error={!!slipError}
            onSelect={([file]) => slipUpload.upload(file)}
            onRemove={() => onChange({ slip: null })}
          />
          <FieldMessage message={slipError} />
        </div>
      )}
    </div>
  )
}
