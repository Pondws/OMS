import { cn } from "@/lib/utils"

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
  return (
    <div role="group" aria-label="มุมมอง" className="flex flex-wrap gap-1 border-b">
      {ORDER_VIEWS.map((view) => {
        const isSelected = view === value
        return (
          <button
            key={view}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(view)}
            className={cn(
              "-mb-px flex cursor-pointer items-center gap-2 rounded-t-sm border-b-2 border-transparent px-3 py-2 text-sm font-medium whitespace-nowrap hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
              isSelected
                ? "border-selected-border bg-selected text-link hover:bg-selected"
                : "text-muted-foreground-strong",
            )}
          >
            {VIEW_TEXT[view]}
            {counts && (
              <span className="rounded-full bg-muted px-2 text-xs text-muted-foreground-strong tabular-nums">
                {counts[view].toLocaleString()}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
