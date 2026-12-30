"use client"

import { useId, useRef } from "react"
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
import { NO_DELETE_TEXT, VIEW_ONLY_TEXT } from "@/lib/permissions"
import type { MoveDirection } from "@/types/move-direction-type"
import type { Status } from "@/types/status-type"

type Props = {
  name: string
  status: Status
  /** ชื่อคำสั่งเปลี่ยนสถานะ เช่น สินค้าใช้ "เปิดขาย" */
  statusText?: Record<Status, string>
  canEdit: boolean
  canDelete: boolean
  /** id ของปุ่มเมนู ใช้คืนโฟกัสหลังแถวย้ายที่ */
  triggerId?: string
  /** ไม่ส่ง = ตารางนี้จัดลำดับเองไม่ได้ */
  move?: {
    isFirst: boolean
    isLast: boolean
    /** มี = ตอนนี้ย้ายไม่ได้ แสดงเหตุผลในเมนู */
    disabledReason?: string
    onMove: (direction: MoveDirection) => void
  }
  onEdit: () => void
  onToggleStatus: () => void
  /** `trigger` คือปุ่มที่ควรได้โฟกัสคืนเมื่อปิดกล่องยืนยัน */
  onDelete: (trigger: HTMLElement | null) => void
}

export function RowMenu({
  name,
  status,
  statusText = STATUS_TEXT,
  canEdit,
  canDelete,
  triggerId,
  move,
  onEdit,
  onToggleStatus,
  onDelete,
}: Props) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const reasonId = useId()
  const moveReasonId = useId()
  const editProps = canEdit ? {} : { disabled: true, "aria-describedby": reasonId }
  const moveProps =
    canEdit && move?.disabledReason
      ? { disabled: true, "aria-describedby": moveReasonId }
      : editProps
  const deleteProps = canDelete ? {} : { disabled: true, "aria-describedby": reasonId }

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
          {!(canEdit && canDelete) && (
            <p id={reasonId} className="px-1.5 py-1 text-xs text-muted-foreground max-md:px-3">
              {canEdit ? NO_DELETE_TEXT : VIEW_ONLY_TEXT}
            </p>
          )}
          <DropdownMenuItem {...editProps} onClick={onEdit}>
            <Pencil />
            แก้ไข
          </DropdownMenuItem>
          {move && (
            <>
              {canEdit && move.disabledReason && (
                <p
                  id={moveReasonId}
                  className="max-w-56 px-1.5 py-1 text-xs text-muted-foreground max-md:px-3"
                >
                  {move.disabledReason}
                </p>
              )}
              <DropdownMenuItem
                disabled={move.isFirst}
                {...moveProps}
                onClick={() => move.onMove("UP")}
              >
                <ArrowUp />
                ย้ายขึ้น
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={move.isLast}
                {...moveProps}
                onClick={() => move.onMove("DOWN")}
              >
                <ArrowDown />
                ย้ายลง
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem {...editProps} onClick={onToggleStatus}>
            <Power />
            {statusText[status === "ACTIVE" ? "INACTIVE" : "ACTIVE"]}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            {...deleteProps}
            onClick={() => onDelete(triggerRef.current)}
          >
            <Trash2 />
            ลบ
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
