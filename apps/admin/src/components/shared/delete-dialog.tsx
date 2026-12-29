"use client"

import { useRef, type ReactNode } from "react"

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
  /** ยังลบไม่ได้จนกว่าจะกรอกข้อมูลใน `children` ครบ */
  deleteDisabled?: boolean
  onDelete: () => void
  /** ไม่ส่ง = ไม่เสนอปิดใช้งานแทน */
  onDeactivate?: () => void
  deactivateText?: string
  onClose: () => void
  /** ช่องที่ต้องกรอกก่อนลบ */
  children?: ReactNode
  /** element ที่ได้โฟกัสเมื่อปิดกล่อง `null` = ปุ่มที่เปิดกล่อง `false` = ไม่ย้ายโฟกัส */
  getReturnFocus: () => HTMLElement | null | false
}

export function DeleteDialog({
  open,
  title,
  description,
  error,
  isPending,
  deleteText,
  deleteDisabled = false,
  onDelete,
  onDeactivate,
  deactivateText = "ปิดใช้งานแทน",
  onClose,
  children,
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

        {children}

        <AlertDialogFooter className="sm:flex-wrap">
          <AlertDialogCancel ref={cancelRef} disabled={isPending}>
            {deleteText ? "ยกเลิก" : "ปิด"}
          </AlertDialogCancel>
          {onDeactivate && (
            <AlertDialogAction variant="outline" disabled={isPending} onClick={onDeactivate}>
              {deactivateText}
            </AlertDialogAction>
          )}
          {deleteText && (
            <AlertDialogAction
              variant="destructive"
              disabled={isPending || deleteDisabled}
              onClick={onDelete}
            >
              {deleteText}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
