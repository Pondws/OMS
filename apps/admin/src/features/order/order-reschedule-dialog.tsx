"use client"

import { useEffect, useRef, useState, type SubmitEvent } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { CalendarClock } from "lucide-react"
import { toast } from "sonner"

import { FieldMessage } from "@/components/shared/field-message"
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
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { MAX_REASON_LENGTH } from "@/features/payment"
import { useFocusInvalid } from "@/hooks/use-focus-invalid"
import { useNow } from "@/hooks/use-now"
import { formatThaiDateTime, parseDay, toDay, toThaiDay } from "@/lib/day"
import { handleError } from "@/lib/handle-error"
import { formatOrderNumber } from "@/lib/order-ref"

import {
  checkReschedule,
  getRescheduledText,
  isPastTime,
  toRescheduleBody,
  toRescheduleValues,
  type RescheduleValues,
} from "./order-reschedule-form"
import { rescheduleOrderMutation } from "./order.queries"
import type { OrderType } from "./order.types"
import { useResendable } from "./use-resendable"

/** id ของเหตุผลที่เลื่อนนัดไม่ได้ ซึ่งแสดงแยกจากปุ่ม */
export const RESCHEDULE_BLOCKED_ID = "order-reschedule-blocked"

export function RescheduleAction({ order }: { order: OrderType.Detail }) {
  const [isOpen, setIsOpen] = useState(false)
  const [openCount, setOpenCount] = useState(0)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const { rescheduling } = order

  return (
    <>
      {rescheduling && (
        <Button
          ref={buttonRef}
          variant="outline"
          disabled={!rescheduling.isAllowed}
          aria-describedby={rescheduling.isAllowed ? undefined : RESCHEDULE_BLOCKED_ID}
          onClick={() => {
            setOpenCount((count) => count + 1)
            setIsOpen(true)
          }}
        >
          <CalendarClock />
          เลื่อนนัด
        </Button>
      )}
      {/* อยู่ต่อแม้ปุ่มหายไป เพราะออเดอร์อาจจบระหว่างที่ยังไม่รู้ผลของการส่ง */}
      {openCount > 0 && (
        <RescheduleDialog
          key={openCount}
          open={isOpen}
          order={order}
          onClose={() => setIsOpen(false)}
          getReturnFocus={() => buttonRef.current}
        />
      )}
    </>
  )
}

type DialogProps = {
  open: boolean
  order: OrderType.Detail
  onClose: () => void
  getReturnFocus: () => HTMLElement | null
}

/** ใช้ `key` ใหม่ทุกครั้งที่เปิด ค่าที่กรอกครั้งก่อนจึงไม่ติดมา */
function RescheduleDialog({ open, order, onClose, getReturnFocus }: DialogProps) {
  const now = useNow()
  const today = parseDay(toThaiDay(now))
  // ออเดอร์โหลดใหม่เองได้ระหว่างที่กล่องเปิดอยู่ ต้องรู้ว่าต่างจากที่เห็นตอนเปิดหรือไม่
  const [opened] = useState(order)
  const [values, setValues] = useState(() => toRescheduleValues(order.dueAt, now))
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [refusal, setRefusal] = useState<string>()
  const problemRef = useRef<HTMLDivElement>(null)
  const { ref, focusInvalid } = useFocusInvalid<HTMLFormElement>()
  const { send, resend, isUnknown, isSending, unknownCount } = useResendable({
    mutation: rescheduleOrderMutation(useQueryClient(), order.id),
    onDone: ({ dueAt }, body: OrderType.RescheduleBody) => {
      toast.success(getRescheduledText(order.number, body.dueAt, dueAt))
      onClose()
    },
    onRefused: (error) => setRefusal(handleError(error)),
  })

  const isStale = order.updatedAt !== opened.updatedAt && !isSending && !isUnknown
  const blocker = isSending || isStale ? null : order.rescheduling?.blocker
  const message = isStale
    ? "ออเดอร์นี้เพิ่งมีการเปลี่ยนแปลง จึงยังไม่ได้เลื่อนนัด ปิดกล่องเพื่อดูข้อมูลล่าสุดก่อนทำต่อ"
    : (blocker ?? (isSending ? undefined : refusal))
  const hasProblem = !isSending && (isUnknown || !!message)
  // ปุ่มที่กดเสียโฟกัสไปตอนกำลังส่ง และกล่องข้อความรับโฟกัสได้หลังแสดงแล้วเท่านั้น
  useEffect(() => {
    if (open && hasProblem) problemRef.current?.focus()
  }, [open, hasProblem, message, unknownCount])

  const isLocked = isSending || isUnknown || isStale || !!blocker
  const problems = checkReschedule(values, opened.dueAt, now)
  const errors = hasSubmitted && !isLocked ? problems : {}
  const change = (next: Partial<RescheduleValues>) =>
    setValues((current) => ({ ...current, ...next }))

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isUnknown) return resend()
    if (isLocked) return
    setHasSubmitted(true)
    if (Object.keys(problems).length > 0) return focusInvalid()
    setRefusal(undefined)
    send(toRescheduleBody(opened, values))
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !isSending) onClose()
      }}
    >
      <AlertDialogContent
        className="max-h-[calc(100svh-2rem)] overflow-y-auto data-[size=default]:sm:max-w-xl"
        finalFocus={getReturnFocus}
      >
        <form ref={ref} onSubmit={submit} className="grid gap-5" noValidate>
          <AlertDialogHeader>
            <AlertDialogTitle>เลื่อนนัด {formatOrderNumber(order.number)}</AlertDialogTitle>
            <AlertDialogDescription>
              นัดเดิม {formatThaiDateTime(opened.dueAt)} เปลี่ยนเฉพาะวันและเวลารับ สถานะ สต็อก
              และยอดเงินเหมือนเดิม
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="flex flex-wrap gap-6">
            <div className="space-y-2">
              <p id="reschedule-day" className="text-sm font-medium">
                วันรับใหม่
              </p>
              <Calendar
                mode="single"
                aria-labelledby="reschedule-day"
                className="rounded-md border"
                today={today}
                disabled={isLocked || (today && { before: today })}
                defaultMonth={parseDay(values.day) ?? today}
                selected={parseDay(values.day)}
                onSelect={(date) => change({ day: date ? toDay(date) : "" })}
              />
              <FieldMessage message={errors.day} />
            </div>
            <div className="min-w-48 flex-1 space-y-5">
              <Input
                type="time"
                label="เวลารับใหม่ (เวลาไทย)"
                value={values.time}
                readOnly={isLocked}
                error={!!errors.time}
                helperText={errors.time ?? (isPastTime(values, now) ? "เวลานี้ผ่านมาแล้ว" : undefined)}
                onChange={(event) => change({ time: event.target.value })}
              />
              <Input
                label="เหตุผล"
                maxLength={MAX_REASON_LENGTH}
                autoComplete="off"
                value={values.reason}
                readOnly={isLocked}
                error={!!errors.reason}
                helperText={errors.reason ?? "เก็บในประวัติออเดอร์ และถูกล้างเมื่อล้างข้อมูลลูกค้า"}
                onChange={(event) => change({ reason: event.target.value })}
              />
            </div>
          </div>

          <div ref={problemRef} tabIndex={-1} className="outline-none empty:hidden">
            {isUnknown ? (
              <div
                role="alert"
                className="space-y-1 rounded-md border border-warning bg-warning-soft p-3 text-sm"
              >
                <p className="font-semibold text-warning">ยังไม่รู้ว่าเลื่อนนัดสำเร็จหรือไม่</p>
                <p>กดส่งอีกครั้งเพื่อตรวจสอบ ถ้าครั้งก่อนสำเร็จแล้ว จะไม่เลื่อนซ้ำ</p>
              </div>
            ) : (
              message && (
                <p role="alert" className="text-sm wrap-anywhere text-destructive">
                  {message}
                </p>
              )
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSending}>ปิด</AlertDialogCancel>
            <Button type="submit" disabled={isSending || (isLocked && !isUnknown)}>
              {isSending ? "กำลังบันทึก..." : isUnknown ? "ส่งอีกครั้ง" : "เลื่อนนัด"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
