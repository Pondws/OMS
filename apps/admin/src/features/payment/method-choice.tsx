import { ChoiceGroup } from "@/components/shared/choice-group"

import { METHOD_TEXT } from "./payment.const"
import { PAYMENT_METHODS } from "./payment.response"
import type { PaymentType } from "./payment.types"

type Props = {
  legend: string
  value: PaymentType.Method | ""
  hints?: Partial<Record<PaymentType.Method, string>>
  error?: string
  disabled: boolean
  onChange: (method: PaymentType.Method) => void
}

export function MethodChoice({ hints, ...props }: Props) {
  return (
    <ChoiceGroup
      {...props}
      choices={PAYMENT_METHODS.map((value) => ({
        value,
        label: METHOD_TEXT[value],
        hint: hints?.[value],
      }))}
    />
  )
}
