import type { ReactNode } from "react"
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react"

import type { SortDir } from "@/lib/list-sort"
import { cn } from "@/lib/utils"

type Props = {
  /** ไม่มี = ไม่ได้เรียงด้วยคอลัมน์นี้ */
  direction: SortDir | undefined
  /** คอลัมน์ชิดขวาวางไอคอนไว้หน้าชื่อ ชื่อจะได้ตรงกับตัวเลข */
  isRightAligned: boolean
  onClick: () => void
  children: ReactNode
}

export function SortButton({ direction, isRightAligned, onClick, children }: Props) {
  const Icon = direction ? { asc: ArrowUp, desc: ArrowDown }[direction] : ChevronsUpDown

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "-mx-1 inline-flex h-8 cursor-pointer items-center gap-1 rounded-sm px-1 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
        isRightAligned && "flex-row-reverse",
      )}
    >
      {children}
      <Icon
        className={cn("size-3.5 shrink-0", !direction && "text-muted-foreground")}
        aria-hidden
      />
    </button>
  )
}
