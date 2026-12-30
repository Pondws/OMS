"use client"

import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatPhone } from "@/features/customer"
import type { SlipUpload } from "@/features/payment"
import { formatThaiDateTime, toThaiDateTime } from "@/lib/day"
import { formatBaht } from "@/lib/format-money"

import { FulfillmentLabel } from "./fulfillment-label"
import { CustomCakeDetails } from "./order-form-item"
import type { OrderStepProps } from "./order-form.types"
import { getCurrentAddress, type OrderStepId } from "./order-form.values"
import { OrderPaymentFields } from "./order-payment-fields"
import { CHANNEL_TEXT } from "./order.const"
import { StockWarning } from "./stock-warning"

type SectionProps = {
  title: string
  disabled: boolean
  onEdit: () => void
  children: ReactNode
}

function ReviewSection({ title, disabled, onEdit, children }: SectionProps) {
  return (
    <section aria-label={title} className="space-y-2 border-b pb-4 text-sm">
      <div className="flex items-center justify-between gap-3">
        <h5 className="font-medium">{title}</h5>
        <Button
          variant="link"
          size="sm"
          aria-label={`แก้ไข${title}`}
          disabled={disabled}
          onClick={onEdit}
        >
          แก้ไข
        </Button>
      </div>
      <div className="space-y-1 wrap-anywhere">{children}</div>
    </section>
  )
}

type Props = OrderStepProps & {
  customerName: string | null
  /** กำลังส่งหรือยังไม่รู้ผล ค่าต้องไม่ต่างจากที่ส่งไปแล้ว */
  isLocked: boolean
  slipUpload: SlipUpload
  canReceiveLess: boolean
  onEdit: (step: OrderStepId) => void
}

export function OrderReviewStep({
  form,
  values,
  customer,
  customerName,
  isLocked,
  slipUpload,
  canReceiveLess,
  onEdit,
}: Props) {
  const { register } = form
  const { errors } = form.formState
  const address = getCurrentAddress(customer.data?.addresses ?? [], values.address)
  const phone = values.customerType === "WALK_IN" ? values.walkInPhone : customer.data?.phone

  return (
    <div className="space-y-4">
      <ReviewSection title="ลูกค้าและช่องทาง" disabled={isLocked} onEdit={() => onEdit("customer")}>
        <p className="font-medium">{customerName}</p>
        {phone && <p className="tabular-nums">{formatPhone(phone)}</p>}
        {values.channel && <p>ช่องทาง {CHANNEL_TEXT[values.channel]}</p>}
      </ReviewSection>

      <ReviewSection title="สินค้า" disabled={isLocked} onEdit={() => onEdit("items")}>
        <ul className="space-y-3">
          {values.items.map((item) => (
            <li key={item.key} className="space-y-2">
              <p>
                <span className="font-medium">{item.name}</span>
                {item.type === "SKU" && item.variantLabel && ` · ${item.variantLabel}`}{" "}
                <span className="tabular-nums">
                  {formatBaht(item.unitPrice)} × {item.quantity}
                </span>
              </p>
              <StockWarning item={item} />
              {item.type === "CUSTOM" && <CustomCakeDetails item={item} />}
            </li>
          ))}
        </ul>
        {values.instructions.trim() && (
          <p className="pt-2 whitespace-pre-line">คำขอพิเศษ: {values.instructions}</p>
        )}
      </ReviewSection>

      <ReviewSection title="วันและวิธีรับ" disabled={isLocked} onEdit={() => onEdit("fulfillment")}>
        {values.dueDay && values.dueTime && (
          <p className="font-medium tabular-nums">
            {formatThaiDateTime(toThaiDateTime(values.dueDay, values.dueTime))}
          </p>
        )}
        {values.fulfillment && <FulfillmentLabel fulfillment={values.fulfillment} />}
        {values.fulfillment === "DELIVERY" && address && (
          <>
            <p>
              {address.recipientName} · {formatPhone(address.recipientPhone)}
            </p>
            <p className="whitespace-pre-line">
              {address.address} {address.postalCode}
            </p>
          </>
        )}
      </ReviewSection>

      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <Input
          {...register("discount", {
            // ลบส่วนลดแล้วไม่ต้องมีเหตุผล ตรวจเฉพาะเมื่อมีข้อความอยู่ จะได้ไม่เตือนก่อนเริ่มกรอก
            onChange: () => {
              if (form.getFieldState("discountReason").error) void form.trigger("discountReason")
            },
          })}
          label="ส่วนลด (บาท)"
          inputMode="decimal"
          autoComplete="off"
          readOnly={isLocked}
          error={!!errors.discount}
          helperText={errors.discount?.message ?? "ไม่มีให้เว้นว่าง"}
        />
        <Input
          {...register("discountReason")}
          label="เหตุผลของส่วนลด"
          autoComplete="off"
          readOnly={isLocked}
          error={!!errors.discountReason}
          helperText={errors.discountReason?.message}
        />
      </div>

      <OrderPaymentFields
        form={form}
        values={values}
        slipUpload={slipUpload}
        canReceiveLess={canReceiveLess}
        isLocked={isLocked}
      />
    </div>
  )
}
