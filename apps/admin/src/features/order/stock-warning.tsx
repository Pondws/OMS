import { TriangleAlert } from "lucide-react"

import { getShortage } from "./order-form.items"
import type { OrderFormItem } from "./order-form.values"

/** เตือนอย่างเดียว ยังบันทึกออเดอร์ได้ เพราะร้านทำเพิ่มก่อนวันรับได้ */
export function StockWarning({ item }: { item: OrderFormItem }) {
  if (item.type !== "SKU" || getShortage(item) === 0) return null

  return (
    <p className="flex items-start gap-1.5 text-sm text-warning">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      สต็อกหักยอดจองแล้วเหลือ {Math.max(0, item.available).toLocaleString()} ขาดอีก{" "}
      {getShortage(item).toLocaleString()} ชิ้น
    </p>
  )
}
