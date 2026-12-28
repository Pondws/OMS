"use client"

import { useRef } from "react"
import { Ellipsis, Pencil, Power, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Status } from "@/types/status-type"

type Props = {
  name: string
  status: Status
  onEdit: () => void
  onToggleStatus: () => void
  /** `trigger` คือปุ่มที่ควรได้โฟกัสคืนเมื่อปิดกล่องยืนยัน */
  onDelete: (trigger: HTMLElement | null) => void
}

export function RowMenu({ name, status, onEdit, onToggleStatus, onDelete }: Props) {
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    // เมนูแสดงนอกตาราง แต่ event ของ React ยังส่งขึ้นไปถึงแถว
    <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={triggerRef}
          render={<Button variant="ghost" size="icon-sm" aria-label={`เมนูของ ${name}`} />}
        >
          <Ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" bottomSheetOnMobile>
          <DropdownMenuGroup className="md:hidden">
            <DropdownMenuLabel className="wrap-anywhere">{name}</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuItem onClick={onEdit}>
            <Pencil />
            แก้ไข
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onToggleStatus}>
            <Power />
            {status === "ACTIVE" ? "ปิดใช้งาน" : "เปิดใช้งาน"}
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
