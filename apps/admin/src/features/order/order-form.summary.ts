import { satangToText, toSatang } from "@/lib/satang"

import { parseQuantity } from "./order-form.items"
import type { OrderFormValues } from "./order-form.values"

type SummaryValues = Pick<OrderFormValues, "items" | "discount" | "deliveryFee" | "fulfillment">

/** ยอดที่แสดงระหว่างกรอก สูตรเดียวกับ `orderTotals` ของ API ซึ่งคำนวณใหม่ตอนบันทึกเสมอ */
export const getOrderSummary = (values: SummaryValues) => {
  const lines = values.items.map(
    ({ unitPrice, quantity }) => toSatang(unitPrice) * BigInt(parseQuantity(quantity)),
  )
  const itemsTotal = lines.reduce((sum, line) => sum + line, BigInt(0))
  const discount = toSatang(values.discount)
  const deliveryFee = values.fulfillment === "DELIVERY" ? toSatang(values.deliveryFee) : BigInt(0)

  return {
    lineTotals: lines.map(satangToText),
    itemsTotal: satangToText(itemsTotal),
    discount: satangToText(discount),
    deliveryFee: satangToText(deliveryFee),
    /** null = ส่วนลดเกินราคารายการ */
    total: discount > itemsTotal ? null : satangToText(itemsTotal - discount + deliveryFee),
  }
}
