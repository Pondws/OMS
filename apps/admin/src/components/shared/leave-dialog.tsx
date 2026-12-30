"use client"

import { useRef } from "react"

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

type Props = {
  open: boolean
  title?: string
  /** บอกว่าอะไรจะหาย */
  description: string
  stayText?: string
  leaveText?: string
  onStay: () => void
  onLeave: () => void
  /** ไม่ใส่ = กลับไปที่ที่โฟกัสอยู่ก่อนถาม คืน false = ไม่ย้ายโฟกัส */
  getReturnFocus?: () => HTMLElement | null | false
}

/** ใช้คู่กับ `useLeaveGuard` หรือ `SideSheet` */
export function LeaveDialog({
  open,
  title = "ออกโดยไม่บันทึกหรือไม่",
  description,
  stayText = "แก้ไขต่อ",
  leaveText = "ออกโดยไม่บันทึก",
  onStay,
  onLeave,
  getReturnFocus,
}: Props) {
  const stayRef = useRef<HTMLButtonElement>(null)

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onStay()
      }}
    >
      <AlertDialogContent initialFocus={stayRef} finalFocus={getReturnFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel ref={stayRef}>{stayText}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onLeave}>
            {leaveText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
