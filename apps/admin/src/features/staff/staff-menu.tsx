"use client"

import { useId, useRef } from "react"
import { EllipsisVertical, Power, UserCog } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import type { StaffType } from "./staff.types"

type Props = {
  item: StaffType.ListItem
  /** ทำอะไรกับบัญชีนี้ไม่ได้เพราะอะไร */
  lockReason?: string
  /** `trigger` คือปุ่มที่ควรได้โฟกัสคืนเมื่อปิดกล่อง */
  onChangeRole: (trigger: HTMLElement | null) => void
  onClose: (trigger: HTMLElement | null) => void
  onReopen: () => void
}

export function StaffMenu({ item, lockReason, onChangeRole, onClose, onReopen }: Props) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const reasonId = useId()
  const lockProps = lockReason ? { disabled: true, "aria-describedby": reasonId } : {}

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={triggerRef}
          render={<Button variant="ghost" size="icon-sm" aria-label={`เมนูของ ${item.name}`} />}
        >
          <EllipsisVertical />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto max-w-60">
          {lockReason && (
            <p id={reasonId} className="px-1.5 py-1 text-xs text-muted-foreground">
              {lockReason}
            </p>
          )}
          <DropdownMenuItem {...lockProps} onClick={() => onChangeRole(triggerRef.current)}>
            <UserCog />
            เปลี่ยนตำแหน่ง
          </DropdownMenuItem>
          {item.status === "ACTIVE" ? (
            <DropdownMenuItem
              variant="destructive"
              {...lockProps}
              onClick={() => onClose(triggerRef.current)}
            >
              <Power />
              ปิดบัญชี
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem {...lockProps} onClick={onReopen}>
              <Power />
              เปิดบัญชีอีกครั้ง
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
