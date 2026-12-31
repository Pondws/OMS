import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { formatOrderNumber } from "@/lib/order-ref"

import { LARGE_BUTTON, STEP_TEXT } from "./production.const"
import type { ProductionType } from "./production.types"

type Props = {
  open: boolean
  number: number
  step: ProductionType.Step
  /** ใบงานเปลี่ยนไประหว่างที่กล่องเปิดอยู่ */
  isStale: boolean
  isSending: boolean
  onConfirm: () => void
  onClose: () => void
  getReturnFocus: () => HTMLElement | null
}

export function DoneDialog({
  open,
  number,
  step,
  isStale,
  isSending,
  onConfirm,
  onClose,
  getReturnFocus,
}: Props) {
  const problems = isSending
    ? []
    : isStale
      ? ["ใบงานนี้เพิ่งเปลี่ยน ปิดกล่องเพื่อดูข้อมูลล่าสุดก่อนทำต่อ"]
      : step.blockers

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !isSending) onClose()
      }}
    >
      <AlertDialogContent
        className="max-h-[calc(100svh-2rem)] overflow-y-auto"
        finalFocus={getReturnFocus}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>
            {STEP_TEXT[step.to]} {formatOrderNumber(number)}
          </AlertDialogTitle>
          <AlertDialogDescription>
            สถานะจะเปลี่ยนเป็น &quot;พร้อมส่งหรือรับ&quot; ถ้ากดผิดต้องให้ผู้จัดการย้อนให้
          </AlertDialogDescription>
        </AlertDialogHeader>

        <ul className="space-y-1 rounded-md bg-muted p-3 text-sm wrap-anywhere">
          {step.notices.map((notice) => (
            <li key={notice}>{notice}</li>
          ))}
          {step.isAllowed && step.notices.length === 0 && <li>ใบงานนี้ไม่มีสินค้าที่ต้องตัดสต็อก</li>}
        </ul>

        {problems.length > 0 && (
          <div role="alert" className="space-y-1 text-sm wrap-anywhere text-destructive">
            {problems.map((problem) => (
              <p key={problem}>{problem}</p>
            ))}
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel className={LARGE_BUTTON} disabled={isSending}>
            ปิด
          </AlertDialogCancel>
          <Button
            className={LARGE_BUTTON}
            disabled={isSending || isStale || !step.isAllowed}
            onClick={onConfirm}
          >
            {isSending ? "กำลังบันทึก..." : STEP_TEXT[step.to]}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
