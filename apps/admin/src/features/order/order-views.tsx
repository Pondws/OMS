import { ViewTabs } from "@/components/shared/view-tabs"

import { VIEW_TEXT } from "./order.const"
import { ORDER_VIEWS } from "./order.response"
import type { OrderType } from "./order.types"

type Props = {
  value: OrderType.View
  /** ไม่มี = ยังโหลดไม่ได้ เลือกมุมมองได้ตามปกติ */
  counts: Record<OrderType.View, number> | undefined
  onChange: (view: OrderType.View) => void
}

export function OrderViews({ value, counts, onChange }: Props) {
  const views = ORDER_VIEWS.map((view) => ({
    value: view,
    label: VIEW_TEXT[view],
    count: counts?.[view],
  }))
  return <ViewTabs views={views} value={value} onChange={onChange} />
}
