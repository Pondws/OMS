import type { ReactNode } from "react"
import { SearchX } from "lucide-react"

import { Button } from "@/components/ui/button"

import { EmptyState } from "./empty-state"
import { ErrorState } from "./error-state"

type Props = {
  isError: boolean
  onRetry?: () => void
  isFiltered: boolean
  onClearFilters?: () => void
  noMatchAction?: ReactNode
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
}

/** เหตุผลที่รายการว่าง: โหลดไม่สำเร็จ ไม่ตรงกับตัวกรอง หรือยังไม่มีข้อมูล */
export function ListMessage({
  isError,
  onRetry,
  isFiltered,
  onClearFilters,
  noMatchAction,
  emptyTitle = "ยังไม่มีข้อมูล",
  emptyDescription,
  emptyAction,
}: Props) {
  if (isError) return <ErrorState onRetry={onRetry} />
  if (isFiltered) {
    return (
      <EmptyState
        icon={SearchX}
        title="ไม่พบรายการที่ตรงกับตัวกรอง"
        description="ลองเปลี่ยนตัวกรอง หรือล้างตัวกรองเพื่อดูทั้งหมด"
        action={
          <div className="flex flex-wrap justify-center gap-2">
            {onClearFilters && (
              <Button type="button" variant="outline" onClick={onClearFilters}>
                ล้างตัวกรอง
              </Button>
            )}
            {noMatchAction}
          </div>
        }
      />
    )
  }
  return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
}
