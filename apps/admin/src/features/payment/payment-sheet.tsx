"use client"

import type { ReactNode, SubmitEvent } from "react"

import { SideSheet, useSheetGuard } from "@/components/shared/side-sheet"
import { Button } from "@/components/ui/button"

type Props = {
  open: boolean
  title: string
  description?: string
  submitText: string
  submitVariant?: "default" | "destructive"
  isSending: boolean
  isUploading?: boolean
  /** มีสิ่งที่กรอกไว้และจะหายเมื่อปิด ถ้ายังไม่รู้ผลของครั้งก่อนค่าไม่หาย จึงไม่ต้องถาม */
  isDirty: boolean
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

type FormProps = Omit<Props, "open" | "title" | "description" | "onClose" | "getReturnFocus">

function PaymentForm({
  submitText,
  submitVariant = "default",
  isSending,
  isUploading = false,
  isDirty,
  isSubmitDisabled = false,
  error,
  notice,
  onSubmit,
  children,
}: FormProps) {
  useSheetGuard({ isDirty, isBusy: isSending || isUploading })
  const isDisabled = isSending || isUploading || isSubmitDisabled

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isDisabled && !notice) onSubmit()
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {children}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {notice || (
        <Button type="submit" variant={submitVariant} className="w-full" disabled={isDisabled}>
          {isSending ? "กำลังบันทึก..." : submitText}
        </Button>
      )}
    </form>
  )
}

/** กล่องของทุกคำสั่งเงิน ปิดไม่ได้ระหว่างส่ง เพราะจะไม่เห็นว่าสำเร็จหรือไม่ */
export function PaymentSheet({
  open,
  title,
  description,
  onClose,
  getReturnFocus,
  ...formProps
}: Props) {
  return (
    <SideSheet
      open={open}
      onClose={onClose}
      size="lg"
      getReturnFocus={getReturnFocus}
      title={title}
      description={description}
    >
      <PaymentForm {...formProps} />
    </SideSheet>
  )
}
