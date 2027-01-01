"use client"

import { ChoiceGroup } from "@/components/shared/choice-group"
import { TextareaField } from "@/components/shared/textarea-field"
import { Input } from "@/components/ui/input"
import { cleanPhone } from "@/lib/clean-input"

import { OrderCustomerPicker } from "./order-customer-picker"
import { getSavedNameText } from "./order-form.saved"
import type { OrderStepProps } from "./order-form.types"
import { chooseCustomer, chooseCustomerType, type OrderFormValues } from "./order-form.values"
import { CHANNEL_TEXT, KITCHEN_HINT } from "./order.const"
import { ORDER_CHANNELS } from "./order.response"

const CUSTOMER_TYPES = [
  { value: "CUSTOMER" as const, label: "ลูกค้าในระบบ" },
  { value: "WALK_IN" as const, label: "ลูกค้าหน้าร้าน", hint: "ไม่เก็บข้อมูลลูกค้า รับที่ร้านเท่านั้น" },
]

const CHANNELS = ORDER_CHANNELS.map((value) => ({ value, label: CHANNEL_TEXT[value] }))

export function OrderCustomerStep({ form, values, customer, saved }: OrderStepProps) {
  const { register, setValue, getValues, clearErrors } = form
  const { errors } = form.formState

  const applyCustomer = (next: OrderFormValues) => {
    setValue("customerType", next.customerType)
    setValue("customerId", next.customerId)
    setValue("address", next.address)
    setValue("fulfillment", next.fulfillment)
    clearErrors("customerId")
  }

  return (
    <div className="@container space-y-6">
      <ChoiceGroup
        legend="ลูกค้า"
        choices={CUSTOMER_TYPES}
        value={values.customerType}
        onChange={(type) => applyCustomer(chooseCustomerType(getValues(), type))}
      />

      {values.customerType === "CUSTOMER" ? (
        <OrderCustomerPicker
          customerId={values.customerId}
          customer={customer}
          savedNameText={customer.data ? getSavedNameText(saved, customer.data) : null}
          error={errors.customerId?.message}
          onSelect={(id) => applyCustomer(chooseCustomer(getValues(), id))}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:@sm:grid-cols-2">
          <Input
            {...register("walkInName")}
            label="ชื่อ (ไม่บังคับ)"
            autoComplete="off"
            maxLength={200}
            error={!!errors.walkInName}
            helperText={errors.walkInName?.message}
          />
          <Input
            {...register("walkInPhone")}
            clean={cleanPhone}
            label="เบอร์โทร (ไม่บังคับ)"
            type="tel"
            autoComplete="off"
            error={!!errors.walkInPhone}
            helperText={errors.walkInPhone?.message}
          />
        </div>
      )}

      <ChoiceGroup
        legend="ช่องทางที่สั่ง"
        choices={CHANNELS}
        value={values.channel}
        error={errors.channel?.message}
        onChange={(channel) => setValue("channel", channel, { shouldValidate: true })}
      />

      <TextareaField
        {...register("allergyNote")}
        label="แพ้อาหารที่แจ้งในออเดอร์นี้ (ไม่บังคับ)"
        rows={2}
        maxLength={500}
        placeholder="เช่น คนรับเค้กแพ้ถั่วลิสง"
        hint={KITCHEN_HINT}
        error={errors.allergyNote?.message}
      />
    </div>
  )
}
