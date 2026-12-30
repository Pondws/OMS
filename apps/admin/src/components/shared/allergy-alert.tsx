import type { ReactNode } from "react"
import { TriangleAlert } from "lucide-react"

/** ไม่มีปุ่มปิดโดยตั้งใจ เพราะพลาดแล้วเป็นอันตรายกับลูกค้า */
export function AllergyAlert({ children }: { children: ReactNode }) {
  return (
    <section
      aria-label="แพ้อาหาร"
      className="flex items-start gap-3 rounded-md border border-destructive bg-destructive-soft p-4"
    >
      <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
      <div className="min-w-0 wrap-anywhere">
        <p className="font-semibold text-destructive">แพ้อาหาร</p>
        {children}
      </div>
    </section>
  )
}
