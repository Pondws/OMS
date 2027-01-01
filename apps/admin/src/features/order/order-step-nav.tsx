import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

import type { OrderStepId } from "./order-form.values"

type Props = {
  label: string
  steps: { id: OrderStepId; title: string }[]
  current: OrderStepId
  /** เคยถึงขั้นตรวจสอบแล้ว จึงไปขั้นไหนก็ได้ */
  hasReviewed: boolean
  disabled: boolean
  onSelect: (step: OrderStepId) => void
}

export function OrderStepNav({ label, steps, current, hasReviewed, disabled, onSelect }: Props) {
  const currentIndex = steps.findIndex(({ id }) => id === current)

  return (
    <nav aria-label={label} className="@container mb-4">
      <ol className="grid grid-cols-1 gap-2 @xs:grid-cols-2 @lg:grid-cols-4">
        {steps.map(({ id, title }, index) => {
          const isCurrent = id === current
          const isDone = !isCurrent && (hasReviewed || index < currentIndex)
          return (
            <li key={id}>
              <button
                type="button"
                aria-current={isCurrent ? "step" : undefined}
                disabled={disabled || !isDone}
                onClick={() => onSelect(id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md border bg-card px-3 py-2 text-left text-sm",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isCurrent && "border-primary font-semibold ring-1 ring-primary",
                  isDone && "cursor-pointer hover:bg-muted disabled:cursor-default",
                  !isCurrent && !isDone && "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums",
                    (isCurrent || isDone) && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {isDone ? <Check className="size-3.5" aria-label="ผ่านแล้ว" /> : index + 1}
                </span>
                {title}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
