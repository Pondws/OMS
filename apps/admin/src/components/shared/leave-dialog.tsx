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
  /** บอกว่าอะไรจะหาย */
  description: string
  onStay: () => void
  onLeave: () => void
}

/** ใช้คู่กับ `useLeaveGuard` */
export function LeaveDialog({ open, description, onStay, onLeave }: Props) {
  const stayRef = useRef<HTMLButtonElement>(null)

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onStay()
      }}
    >
      <AlertDialogContent initialFocus={stayRef}>
        <AlertDialogHeader>
          <AlertDialogTitle>ออกโดยไม่บันทึกหรือไม่</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel ref={stayRef}>แก้ไขต่อ</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onLeave}>
            ออกโดยไม่บันทึก
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
