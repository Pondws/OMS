import type { UseQueryResult } from "@tanstack/react-query"
import type { UseFormReturn } from "react-hook-form"

import type { CustomerType } from "@/features/customer"

import type { OrderFormValues } from "./order-form.values"

export type OrderStepProps = {
  form: UseFormReturn<OrderFormValues>
  values: OrderFormValues
  /** ลูกค้าที่เลือก พร้อมการแพ้อาหารและที่อยู่ล่าสุด */
  customer: UseQueryResult<CustomerType.Detail>
}
