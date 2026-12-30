import type { UseQueryResult } from "@tanstack/react-query"
import type { UseFormReturn } from "react-hook-form"

import type { CustomerType } from "@/features/customer"

import type { SavedOrder } from "./order-form.saved"
import type { OrderFormContext } from "./order-form.schema"
import type { OrderFormValues } from "./order-form.values"

export type OrderStepProps = {
  form: UseFormReturn<OrderFormValues, OrderFormContext>
  values: OrderFormValues
  /** ลูกค้าที่เลือก พร้อมการแพ้อาหารและที่อยู่ล่าสุด */
  customer: UseQueryResult<CustomerType.Detail>
  /** มี = กำลังแก้ออเดอร์เดิม */
  saved?: SavedOrder
}
