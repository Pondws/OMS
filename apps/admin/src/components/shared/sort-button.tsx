import type { ReactNode } from "react"
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react"

import type { SortDir } from "@/lib/list-sort"
import { cn } from "@/lib/utils"

type Props = {
  /** ไม่มี = ไม่ได้เรียงด้วยคอลัมน์นี้ */
  direction: SortDir | undefined
  /** ลำดับของคอลัมน์นี้ มีเมื่อเรียงหลายคอลัมน์ */
  position: number | undefined
  /** `isAdding` = กด Shift ค้างไว้ */
  onSort: (isAdding: boolean) => void
  children: ReactNode
}

const DIRECTION = {
  asc: { icon: ArrowUp, text: "น้อยไปมาก" },
  desc: { icon: ArrowDown, text: "มากไปน้อย" },
}

export function SortButton({ direction, position, onSort, children }: Props) {
  const Icon = direction ? DIRECTION[direction].icon : ChevronsUpDown

  return (
    <button
      type="button"
      title="กด Shift ค้างแล้วคลิก เพื่อเรียงเพิ่ม"
      // เบราว์เซอร์เลือกข้อความในหน้าตั้งแต่ mousedown เมื่อกด Shift ค้าง
      onMouseDown={(e) => {
        if (e.shiftKey) e.preventDefault()
      }}
      onClick={(e) => onSort(e.shiftKey)}
      className="-mx-1 inline-flex h-8 cursor-pointer items-center gap-1 rounded-sm px-1 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
      <span className="relative" aria-hidden>
        <Icon className={cn("size-3.5 shrink-0", !direction && "text-muted-foreground")} />
        {/* วางในช่องว่างข้างคอลัมน์ คอลัมน์จะได้ไม่กว้างขึ้นเมื่อมีเลข */}
        {position && (
          <span className="absolute inset-y-0 left-full flex items-center text-xs tabular-nums">
            {position}
          </span>
        )}
      </span>
      {direction && position && (
        <span className="sr-only">
          ลำดับที่ {position} {DIRECTION[direction].text}
        </span>
      )}
    </button>
  )
}
