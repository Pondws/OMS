"use client"

import { ChoiceGroup } from "@/components/shared/choice-group"
import { FieldMessage } from "@/components/shared/field-message"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { useNow } from "@/hooks/use-now"
import { parseDay, toDay, toThaiDateTime, toThaiDay } from "@/lib/day"

import { OrderAddressPicker } from "./order-address-picker"
import type { OrderStepProps } from "./order-form.types"
import { FULFILLMENT_TEXT } from "./order.const"
import type { OrderType } from "./order.types"

export function OrderFulfillmentStep({ form, values, customer, saved }: OrderStepProps) {
  const { register, setValue } = form
  const { errors } = form.formState
  const now = useNow()
  const today = parseDay(toThaiDay(now))
  const isWalkIn = values.customerType === "WALK_IN"
  const isPastTime =
    !!values.dueTime &&
    values.dueDay === toThaiDay(now) &&
    Date.parse(toThaiDateTime(values.dueDay, values.dueTime)) < now

  const changeFulfillment = (fulfillment: OrderType.Fulfillment) => {
    setValue("fulfillment", fulfillment, { shouldValidate: true })
    const defaultAddress = customer.data?.addresses.find(({ isDefault }) => isDefault)
    if (fulfillment === "DELIVERY" && !values.address && defaultAddress) {
      setValue("address", defaultAddress, { shouldValidate: true })
    }
  }

  return (
    <div className="@container space-y-6">
      <div className="flex flex-wrap gap-6">
        <div className="space-y-2">
          <p id="order-due-day" className="text-sm font-medium">
            วันรับ
          </p>
          <Calendar
            mode="single"
            aria-labelledby="order-due-day"
            // ช่องวันหดเมื่อการ์ดแคบกว่าปฏิทิน 1rem + 2px คือระยะขอบและเส้นกรอบของปฏิทิน
            className="rounded-md border [--cell-size:min(--spacing(7),calc((100cqw-1rem-2px)/7))]"
            today={today}
            disabled={today && ((date) => date < today && toDay(date) !== saved?.dueDay)}
            defaultMonth={parseDay(values.dueDay) ?? today}
            selected={parseDay(values.dueDay)}
            onSelect={(date) =>
              setValue("dueDay", date ? toDay(date) : "", { shouldValidate: true })
            }
          />
          <FieldMessage message={errors.dueDay?.message} />
        </div>
        <div className="w-40">
          <Input
            {...register("dueTime")}
            type="time"
            label="เวลารับ (เวลาไทย)"
            error={!!errors.dueTime}
            helperText={errors.dueTime?.message ?? (isPastTime ? "เวลานี้ผ่านมาแล้ว" : undefined)}
          />
        </div>
      </div>

      <ChoiceGroup
        legend="วิธีรับ"
        choices={[
          { value: "PICKUP", label: FULFILLMENT_TEXT.PICKUP },
          {
            value: "DELIVERY",
            label: FULFILLMENT_TEXT.DELIVERY,
            hint: isWalkIn ? "ลูกค้าหน้าร้านเลือกจัดส่งไม่ได้" : undefined,
            disabled: isWalkIn,
          },
        ]}
        value={values.fulfillment}
        error={errors.fulfillment?.message}
        onChange={changeFulfillment}
      />

      {values.fulfillment === "DELIVERY" && customer.data && (
        <>
          <OrderAddressPicker
            customer={customer.data}
            chosen={values.address}
            // ที่อยู่ของลูกค้าคนเดิมต้องไม่ติดไปกับคนใหม่
            saved={saved?.customer?.id === values.customerId ? saved.address : null}
            error={errors.address?.message}
            onSelect={(address) => setValue("address", address, { shouldValidate: true })}
          />
          <div className="w-40">
            <Input
              {...register("deliveryFee")}
              label="ค่าส่ง (บาท)"
              moneyOnly
              autoComplete="off"
              error={!!errors.deliveryFee}
              helperText={errors.deliveryFee?.message ?? "ส่งฟรีใส่ 0"}
            />
          </div>
        </>
      )}
    </div>
  )
}
