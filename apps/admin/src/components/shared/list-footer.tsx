"use client"

import { useEffect } from "react"

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import {
  SelectBase,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"

const DEFAULT_LIMIT_OPTIONS = [10, 20, 50, 100]

type PageItem = number | "start-ellipsis" | "end-ellipsis"

/** เลขหน้าที่จะแสดง เช่น 1 … 4 5 6 … 20 */
function getPageItems(current: number, total: number, siblings = 1): PageItem[] {
  const maxShown = siblings * 2 + 5 // หน้าแรก + หน้าสุดท้าย + หน้าปัจจุบัน + หน้าข้างๆ + ช่อง … 2 ช่อง
  if (total <= maxShown) return Array.from({ length: total }, (_, i) => i + 1)

  const left = Math.max(2, current - siblings)
  const right = Math.min(total - 1, current + siblings)
  const items: PageItem[] = [1]

  if (left > 2) items.push("start-ellipsis")
  for (let p = left; p <= right; p++) items.push(p)
  if (right < total - 1) items.push("end-ellipsis")
  items.push(total)

  return items
}

type Props = {
  /** จำนวนที่แสดงอยู่ในหน้านี้ */
  count: number
  page: number
  limit: number
  total: number
  totalPages: number
  limitOptions?: number[]
  perPageText?: string
  isLoading: boolean
  onPageChange: (page: number, limit: number) => void
  onLimitChange: (limit: number) => void
}

/** จำนวนรายการ ตัวเลือกจำนวนต่อหน้า และเลขหน้า ใช้ใต้ตารางหรือการ์ด */
export function ListFooter({
  count,
  page,
  limit,
  total,
  totalPages,
  limitOptions = DEFAULT_LIMIT_OPTIONS,
  perPageText = "แถวต่อหน้า",
  isLoading,
  onPageChange,
  onLimitChange,
}: Props) {
  const isMobile = useIsMobile()
  const start = total > 0 ? (page - 1) * limit + 1 : 0
  const end = Math.min(page * limit, total)
  const canPrev = page > 1
  const canNext = page < totalPages

  // ใส่ limit ปัจจุบันเข้าไปด้วย ถ้าไม่อยู่ในรายการ ช่องเลือกจะได้ไม่ว่าง
  const limits = limitOptions.includes(limit)
    ? limitOptions
    : [...limitOptions, limit].sort((a, b) => a - b)

  // ลบแถวสุดท้ายของหน้าสุดท้ายแล้วจำนวนหน้าลดลง ให้ถอยกลับไปหน้าที่ยังมีข้อมูล
  useEffect(() => {
    if (!isLoading && totalPages > 0 && page > totalPages) {
      onPageChange(totalPages, limit)
    }
  }, [isLoading, page, totalPages, limit, onPageChange])

  const goTo = (target: number) => (e: React.MouseEvent) => {
    e.preventDefault()
    if (target >= 1 && target <= totalPages && target !== page) onPageChange(target, limit)
  }

  return (
    <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground" aria-live="polite">
        {count > 0 && `แสดง ${start} – ${end} จาก ${total} รายการ`}
      </span>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">{perPageText}</span>
          <SelectBase value={String(limit)} onValueChange={(value) => onLimitChange(Number(value))}>
            <SelectTrigger className="w-20" aria-label={`จำนวน${perPageText}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {limits.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </SelectBase>
        </div>

        {totalPages > 1 && (
          <Pagination className="mx-0 w-auto">
            <PaginationContent className="flex-wrap">
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={goTo(page - 1)}
                  aria-disabled={!canPrev}
                  tabIndex={canPrev ? undefined : -1}
                  className={cn(!canPrev && "pointer-events-none opacity-50")}
                />
              </PaginationItem>

              {isMobile ? (
                <PaginationItem className="px-2 text-sm tabular-nums">
                  หน้า {page} / {totalPages}
                </PaginationItem>
              ) : (
                getPageItems(page, totalPages).map((item) =>
                  typeof item === "number" ? (
                    <PaginationItem key={item}>
                      <PaginationLink
                        href="#"
                        isActive={item === page}
                        aria-label={`หน้า ${item}`}
                        onClick={goTo(item)}
                      >
                        {item}
                      </PaginationLink>
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={item}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ),
                )
              )}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={goTo(page + 1)}
                  aria-disabled={!canNext}
                  tabIndex={canNext ? undefined : -1}
                  className={cn(!canNext && "pointer-events-none opacity-50")}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </div>
  )
}
