import { cn } from "@/lib/utils"

type Props<TView extends string> = {
  /** `count` ไม่มี = ไม่แสดงจำนวน เช่น ยังโหลดไม่ได้ */
  views: { value: TView; label: string; count?: number }[]
  value: TView
  onChange: (view: TView) => void
  /** สูง 48px สำหรับหน้าที่ใช้บนแท็บเล็ต */
  isLarge?: boolean
}

/** ใช้กับลิงก์ที่หน้าตาเป็นแท็บด้วย */
export const getViewTabClass = (isSelected: boolean) =>
  cn(
    "-mb-px flex cursor-pointer items-center gap-2 rounded-t-sm border-b-2 border-transparent px-3 py-2 text-sm font-medium whitespace-nowrap hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
    isSelected
      ? "border-selected-border bg-selected text-link hover:bg-selected"
      : "text-muted-foreground-strong",
  )

export function ViewTabs<TView extends string>({ views, value, onChange, isLarge }: Props<TView>) {
  return (
    <div role="group" aria-label="มุมมอง" className="flex flex-wrap gap-1 border-b">
      {views.map((view) => {
        const isSelected = view.value === value
        return (
          <button
            key={view.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(view.value)}
            className={cn(getViewTabClass(isSelected), isLarge && "min-h-12 px-4")}
          >
            {view.label}
            {view.count !== undefined && (
              <span className="rounded-full bg-muted px-2 text-xs text-muted-foreground-strong tabular-nums">
                {view.count.toLocaleString()}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
