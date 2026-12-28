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

export type DeleteDialogProps = {
  open: boolean
  title: string
  description: string
  /** เหตุผลที่ทำไม่สำเร็จ */
  error?: string
  isPending: boolean
  /** ไม่ส่ง = ลบไม่ได้ จึงไม่มีปุ่มลบ */
  deleteText?: string
  onDelete: () => void
  /** ไม่ส่ง = ไม่เสนอปิดใช้งานแทน */
  onDeactivate?: () => void
  onClose: () => void
  /** element ที่ได้โฟกัสเมื่อปิดกล่อง */
  getReturnFocus: () => HTMLElement | null
}

export function DeleteDialog({
  open,
  title,
  description,
  error,
  isPending,
  deleteText,
  onDelete,
  onDeactivate,
  onClose,
  getReturnFocus,
}: DeleteDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !isPending) onClose()
      }}
    >
      <AlertDialogContent initialFocus={cancelRef} finalFocus={getReturnFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-anywhere">{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <AlertDialogFooter className="sm:flex-wrap">
          <AlertDialogCancel ref={cancelRef} disabled={isPending}>
            {deleteText ? "ยกเลิก" : "ปิด"}
          </AlertDialogCancel>
          {onDeactivate && (
            <AlertDialogAction variant="outline" disabled={isPending} onClick={onDeactivate}>
              ปิดใช้งานแทน
            </AlertDialogAction>
          )}
          {deleteText && (
            <AlertDialogAction variant="destructive" disabled={isPending} onClick={onDelete}>
              {deleteText}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
