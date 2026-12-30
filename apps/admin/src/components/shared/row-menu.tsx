"use client"

import { useRef } from "react"
import { ArrowDown, ArrowUp, EllipsisVertical, Pencil, Power, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { STATUS_TEXT } from "@/lib/options"
import type { MoveDirection } from "@/types/move-direction-type"
import type { Status } from "@/types/status-type"

type Props = {
  name: string
  status: Status
  /** ชื่อคำสั่งเปลี่ยนสถานะ เช่น สินค้าใช้ "เปิดขาย" */
  statusText?: Record<Status, string>
  /** id ของปุ่มเมนู ใช้คืนโฟกัสหลังแถวย้ายที่ */
  triggerId?: string
  /** ไม่ส่ง = ตารางนี้จัดลำดับเองไม่ได้ */
  move?: { isFirst: boolean; isLast: boolean; onMove: (direction: MoveDirection) => void }
  onEdit: () => void
  onToggleStatus: () => void
  /** `trigger` คือปุ่มที่ควรได้โฟกัสคืนเมื่อปิดกล่องยืนยัน */
  onDelete: (trigger: HTMLElement | null) => void
}

export function RowMenu({
  name,
  status,
  statusText = STATUS_TEXT,
  triggerId,
  move,
  onEdit,
  onToggleStatus,
  onDelete,
}: Props) {
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    // เมนูแสดงนอกตาราง แต่ event ของ React ยังส่งขึ้นไปถึงแถว
    <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={triggerRef}
          id={triggerId}
          render={<Button variant="ghost" size="icon-sm" aria-label={`เมนูของ ${name}`} />}
        >
          <EllipsisVertical />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" bottomSheetOnMobile>
          <DropdownMenuGroup className="md:hidden">
            <DropdownMenuLabel className="wrap-anywhere">{name}</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuItem onClick={onEdit}>
            <Pencil />
            แก้ไข
          </DropdownMenuItem>
          {move && (
            <>
              <DropdownMenuItem disabled={move.isFirst} onClick={() => move.onMove("UP")}>
                <ArrowUp />
                ย้ายขึ้น
              </DropdownMenuItem>
              <DropdownMenuItem disabled={move.isLast} onClick={() => move.onMove("DOWN")}>
                <ArrowDown />
                ย้ายลง
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem onClick={onToggleStatus}>
            <Power />
            {statusText[status === "ACTIVE" ? "INACTIVE" : "ACTIVE"]}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => onDelete(triggerRef.current)}>
            <Trash2 />
            ลบ
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
