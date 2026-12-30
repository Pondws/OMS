"use client"

import { useEffect, useRef, useState, type SubmitEvent } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { ChoiceGroup } from "@/components/shared/choice-group"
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
import { Input } from "@/components/ui/input"
import { MAX_REASON_LENGTH, REASON_HINT } from "@/features/payment"
import { useFocusInvalid } from "@/hooks/use-focus-invalid"
import { formatBaht } from "@/lib/format-money"
import { handleError, isResultUnknown } from "@/lib/handle-error"
import { formatOrderNumber } from "@/lib/order-ref"

import {
  checkStatusForm,
  getChangedText,
  getStepText,
  toStatusBody,
  type StatusValues,
} from "./order-status-form"
import { ORDER_STATUS_TEXT } from "./order.const"
import { changeOrderStatusMutation } from "./order.queries"
import type { OrderType } from "./order.types"

type Props = {
  open: boolean
  order: OrderType.Detail
  to: OrderType.Status
  onClose: () => void
  /** `isChanged` บอกว่าปุ่มที่เปิดกล่องอาจหายไปหลังโหลดออเดอร์ใหม่ */
  getReturnFocus: (isChanged: boolean) => HTMLElement | null
}

function RefundNotice({ order, amount }: { order: OrderType.Detail; amount: string | null }) {
  const { money } = order
  const hasPending = Number(money.pendingAmount) > 0
  if (!Number(amount) && !hasPending) return null

  return (
    <div className="space-y-1 rounded-md border border-warning bg-warning-soft p-3 text-sm">
      {!!Number(amount) && amount && (
        <>
          <p className="font-semibold text-warning">ต้องคืนเงินลูกค้า {formatBaht(amount)}</p>
          <p>
            การยกเลิกไม่ได้คืนเงินให้ หลังคืนแล้วต้องบันทึกแยกด้วยปุ่มคืนเงิน
            {!money.actions.includes("REFUND") && " ซึ่งต้องให้ผู้จัดการหรือแอดมินทำ"}
          </p>
        </>
      )}
      {hasPending && <p>มีสลิปรอตรวจ {formatBaht(money.pendingAmount)} ถ้าเงินเข้าจริงต้องคืนด้วย</p>}
    </div>
  )
}

/** ใช้ `key` ใหม่ทุกครั้งที่เปิด ค่าที่กรอกครั้งก่อนจึงไม่ติดมา */
export function OrderStatusDialog({ open, order, to, onClose, getReturnFocus }: Props) {
  // ออเดอร์โหลดใหม่เองได้ระหว่างที่กล่องเปิดอยู่ ต้องรู้ว่าต่างจากที่เห็นตอนเปิดหรือไม่
  const [opened] = useState(order)
  const [values, setValues] = useState<StatusValues>({ reason: "", stock: "" })
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [unknownBody, setUnknownBody] = useState<OrderType.StatusBody | null>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const problemRef = useRef<HTMLDivElement>(null)
  const { ref, focusInvalid } = useFocusInvalid<HTMLFormElement>()
  const { mutate, isPending, isSuccess, error } = useMutation(
    changeOrderStatusMutation(useQueryClient(), order.id),
  )

  const isSending = isPending || isSuccess
  const isSameVersion = order.updatedAt === opened.updatedAt
  const isStale = !isSameVersion && !isSending && !unknownBody
  const problem = isPending
    ? undefined
    : unknownBody
      ? "unknown"
      : isStale
        ? "stale"
        : error
          ? "refused"
          : undefined
  // ปุ่มที่กดเสียโฟกัสไปตอนกำลังส่ง และกล่องข้อความรับโฟกัสได้หลังแสดงแล้วเท่านั้น
  useEffect(() => {
    if (open && problem) problemRef.current?.focus()
  }, [open, problem])

  // เวอร์ชันเดิมแต่เงินหรือสต็อกอาจเปลี่ยน จึงใช้ขั้นจากข้อมูลล่าสุด
  const step = (isSameVersion ? order : opened).statusSteps.find((item) => item.to === to)
  if (!step) return null

  const isLocked = isSending || !!unknownBody || isStale || !step.isAllowed
  const isCancel = step.kind === "CANCEL"
  const { action, description } = getStepText(step)
  const problems = checkStatusForm(values, step)
  const errors = hasSubmitted && !isLocked ? problems : {}

  const send = (body: OrderType.StatusBody) =>
    mutate(body, {
      onSuccess: ({ status }) => {
        toast.success(getChangedText(order.number, to, status))
        onClose()
      },
      onError: (failure) => {
        // ปฏิเสธการส่งซ้ำ เช่น เพิ่งเสียสิทธิ์ ไม่ได้บอกว่าครั้งแรกไม่สำเร็จ แต่ข้อมูลที่โหลดใหม่บอกได้
        setUnknownBody(isResultUnknown(failure) ? body : null)
      },
    })

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (unknownBody && !isSending) return send(unknownBody)
    if (isLocked) return
    setHasSubmitted(true)
    if (Object.keys(problems).length > 0) return focusInvalid()
    send(toStatusBody(opened, values, step))
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !isPending) onClose()
      }}
    >
      <AlertDialogContent
        className="max-h-[calc(100svh-2rem)] overflow-y-auto data-[size=default]:sm:max-w-lg"
        initialFocus={isCancel ? cancelRef : undefined}
        finalFocus={() => getReturnFocus(isSuccess)}
      >
        <form ref={ref} onSubmit={submit} className="grid gap-5" noValidate>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {action} {formatOrderNumber(order.number)}
            </AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>

          {step.notices.length > 0 && (
            <ul className="space-y-1 rounded-md bg-muted p-3 text-sm wrap-anywhere">
              {step.notices.map((notice) => (
                <li key={notice}>{notice}</li>
              ))}
            </ul>
          )}
          {isCancel && <RefundNotice order={order} amount={step.amountToReturn} />}

          {step.needs.includes("STOCK_CHOICE") && (
            <ChoiceGroup
              legend="ของที่ตัดสต็อกไปแล้ว"
              value={values.stock}
              error={errors.stock}
              disabled={isLocked}
              className="grid sm:grid-cols-2"
              choices={[
                { value: "RETURN", label: "คืนสต็อก", hint: "ของยังขายต่อได้" },
                { value: "DAMAGED", label: "เป็นของเสีย", hint: "ขายต่อไม่ได้ สต็อกไม่เพิ่ม" },
              ]}
              onChange={(stock) => setValues((current) => ({ ...current, stock }))}
            />
          )}
          {step.needs.includes("REASON") && (
            <Input
              label="เหตุผล"
              maxLength={MAX_REASON_LENGTH}
              autoComplete="off"
              value={values.reason}
              readOnly={isLocked}
              error={!!errors.reason}
              helperText={errors.reason ?? REASON_HINT}
              onChange={(event) =>
                setValues((current) => ({ ...current, reason: event.target.value }))
              }
            />
          )}

          <div ref={problemRef} tabIndex={-1} className="outline-none empty:hidden">
            <DialogProblem
              error={error && !unknownBody ? handleError(error) : undefined}
              blockers={isStale || isSending ? [] : step.blockers}
              staleStatus={isStale ? order.status : undefined}
              isUnknown={!!unknownBody}
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel ref={cancelRef} disabled={isPending}>
              {isCancel ? "ไม่ยกเลิก" : "ปิด"}
            </AlertDialogCancel>
            <Button
              type="submit"
              variant={isCancel ? "destructive" : "default"}
              disabled={isSending || (isLocked && !unknownBody)}
            >
              {isSending ? "กำลังบันทึก..." : unknownBody ? "ส่งอีกครั้ง" : action}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function DialogProblem({
  error,
  blockers,
  staleStatus,
  isUnknown,
}: {
  error?: string
  blockers: string[]
  staleStatus?: OrderType.Status
  isUnknown: boolean
}) {
  if (isUnknown) {
    return (
      <div
        role="alert"
        className="space-y-1 rounded-md border border-warning bg-warning-soft p-3 text-sm"
      >
        <p className="font-semibold text-warning">ยังไม่รู้ว่าเปลี่ยนสถานะสำเร็จหรือไม่</p>
        <p>กดส่งอีกครั้งเพื่อตรวจสอบ ถ้าครั้งก่อนสำเร็จแล้ว สต็อกจะไม่ถูกตัดหรือคืนซ้ำ</p>
      </div>
    )
  }
  // API ปฏิเสธด้วยเหตุผลเดียวกับที่ข้อมูลล่าสุดบอก จึงแสดงครั้งเดียว
  const messages = staleStatus ? [] : blockers.length > 0 ? blockers : error ? [error] : []
  if (!messages.length && !staleStatus) return null
  return (
    <div role="alert" className="space-y-1 text-sm wrap-anywhere text-destructive">
      {messages.map((message) => (
        <p key={message}>{message}</p>
      ))}
      {staleStatus && (
        <p>
          ออเดอร์นี้เพิ่งมีการเปลี่ยนแปลง ตอนนี้สถานะคือ{ORDER_STATUS_TEXT[staleStatus]}{" "}
          ปิดกล่องเพื่อดูข้อมูลล่าสุดก่อนทำต่อ
        </p>
      )}
    </div>
  )
}
