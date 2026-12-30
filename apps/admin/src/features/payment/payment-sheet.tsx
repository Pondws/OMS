"use client"

import type { ReactNode, SubmitEvent } from "react"

import { SideSheet } from "@/components/shared/side-sheet"
import { Button } from "@/components/ui/button"

type Props = {
  open: boolean
  title: string
  description?: string
  submitText: string
  submitVariant?: "default" | "destructive"
  isSending: boolean
  /** กดบันทึกไม่ได้ ด้วยเหตุผลที่แสดงอยู่ในกล่องแล้ว */
  isSubmitDisabled?: boolean
  /** เหตุผลที่ API ปฏิเสธ */
  error?: string
  /** แทนปุ่มบันทึกเมื่อยังไม่รู้ผลของครั้งก่อน */
  notice?: ReactNode
  onSubmit: () => void
  onClose: () => void
  getReturnFocus?: () => HTMLElement | null
  children: ReactNode
}

/** กล่องของทุกคำสั่งเงิน ปิดไม่ได้ระหว่างส่ง เพราะจะไม่เห็นว่าสำเร็จหรือไม่ */
export function PaymentSheet({
  open,
  title,
  description,
  submitText,
  submitVariant = "default",
  isSending,
  isSubmitDisabled = false,
  error,
  notice,
  onSubmit,
  onClose,
  getReturnFocus,
  children,
}: Props) {
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isSending && !isSubmitDisabled && !notice) onSubmit()
  }

  return (
    <SideSheet
      open={open}
      onOpenChange={(next) => {
        if (!next && !isSending) onClose()
      }}
      // กดพลาดนอกกล่องแล้วสิ่งที่กรอกจะหาย
      closeOnOutsideClick={false}
      size="lg"
      getReturnFocus={getReturnFocus}
      title={title}
      description={description}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {children}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {notice || (
          <Button
            type="submit"
            variant={submitVariant}
            className="w-full"
            disabled={isSending || isSubmitDisabled}
          >
            {isSending ? "กำลังบันทึก..." : submitText}
          </Button>
        )}
      </form>
    </SideSheet>
  )
}
