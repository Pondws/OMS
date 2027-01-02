import { TriangleAlert } from "lucide-react"

import { getSkuUses, type Shortage } from "./order-form.items"
import type { OrderFormItem } from "./order-form.values"

type Props = {
  item: OrderFormItem
  /** ของทั้งออเดอร์ จาก `getShortages` */
  shortages: Map<string, Shortage>
}

/** เตือนอย่างเดียว ยังบันทึกออเดอร์ได้ เพราะร้านทำเพิ่มก่อนวันรับได้ */
export function StockWarning({ item, shortages }: Props) {
  const skuIds = [...new Set(getSkuUses(item).map(({ skuId }) => skuId))]

  return skuIds.map((skuId) => {
    const shortage = shortages.get(skuId)
    if (!shortage) return null
    const { name, variantLabel, needed, available, missing, isShared } = shortage

    return (
      <p key={skuId} className="flex items-start gap-1.5 text-sm text-warning">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span className="min-w-0 wrap-anywhere">
          {item.type !== "SKU" && `${name}${variantLabel ? ` (${variantLabel})` : ""}: `}
          {isShared && `ทุกรายการในออเดอร์ใช้รวม ${needed.toLocaleString()} ชิ้น `}
          สต็อกหักยอดจองแล้วเหลือ {Math.max(0, available).toLocaleString()} ขาดอีก{" "}
          {missing.toLocaleString()} ชิ้น
        </span>
      </p>
    )
  })
}
