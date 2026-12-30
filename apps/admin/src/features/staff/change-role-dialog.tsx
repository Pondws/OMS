"use client"

import { useState } from "react"

import { FormSelect } from "@/components/shared/form-select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

import { getAccessChanges } from "./staff.access"
import { ROLE_OPTIONS, ROLE_TEXT } from "./staff.const"
import { roleSchema } from "./staff.response"
import type { StaffType } from "./staff.types"

type Props = {
  open: boolean
  item: StaffType.ListItem
  rolePermissions: StaffType.RolePermissions
  /** เหตุผลที่ทำไม่สำเร็จ หรือทำไม่ได้แล้ว */
  error?: string
  isPending: boolean
  isLocked: boolean
  onSubmit: (role: StaffType.Role) => void
  onClose: () => void
  getReturnFocus: () => HTMLElement | null
}

function AccessList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div>
      <p className="font-medium">{title}</p>
      <ul className="list-disc pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

export function ChangeRoleDialog({
  open,
  item,
  rolePermissions,
  error,
  isPending,
  isLocked,
  onSubmit,
  onClose,
  getReturnFocus,
}: Props) {
  // แยกจากตำแหน่งปัจจุบัน เพราะแอดมินคนอื่นอาจเปลี่ยนให้ระหว่างที่กล่องเปิดอยู่
  const [picked, setPicked] = useState<StaffType.Role | null>(null)
  const role = picked ?? item.role
  const isChanged = role !== item.role
  const { gained, lost } = getAccessChanges(rolePermissions[item.role], rolePermissions[role])

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !isPending) onClose()
      }}
    >
      <AlertDialogContent finalFocus={getReturnFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-anywhere">
            เปลี่ยนตำแหน่งของ &quot;{item.name}&quot;
          </AlertDialogTitle>
          <AlertDialogDescription>
            ตอนนี้เป็น{ROLE_TEXT[item.role]} ตำแหน่งใหม่มีผลทันทีหลังบันทึก
          </AlertDialogDescription>
        </AlertDialogHeader>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <FormSelect
          className="w-full"
          ariaLabel="ตำแหน่งใหม่"
          options={ROLE_OPTIONS}
          value={role}
          disabled={isPending || isLocked}
          onChange={(value) => {
            const next = roleSchema.safeParse(value)
            if (next.success) setPicked(next.data)
          }}
        />

        <div aria-live="polite" className="space-y-3 text-sm">
          {!isChanged && <p className="text-muted-foreground">เลือกตำแหน่งใหม่เพื่อดูสิทธิ์ที่เปลี่ยนไป</p>}
          {isChanged && gained.length + lost.length === 0 && <p>สิทธิ์เหมือนเดิม</p>}
          <AccessList title="สิทธิ์ที่ได้เพิ่ม" items={gained} />
          <AccessList title="สิทธิ์ที่เสียไป" items={lost} />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>ยกเลิก</AlertDialogCancel>
          <AlertDialogAction
            disabled={!isChanged || isPending || isLocked}
            onClick={() => onSubmit(role)}
          >
            เปลี่ยนตำแหน่ง
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
