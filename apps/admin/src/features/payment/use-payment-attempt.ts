"use client"

import { useRef, useState } from "react"
import { useMutation, type UseMutationOptions } from "@tanstack/react-query"

import { handleError, isResultUnknown } from "@/lib/handle-error"
import type { PendingRequestStore } from "@/lib/pending-request"

import {
  canForget,
  getUnknownBody,
  isUnresolved,
  reduceAttempt,
  restoreAttempt,
  syncPending,
  type AttemptEvent,
  type AttemptState,
} from "./payment-attempt"

/**
 * การรับหรือคืนเงินหนึ่งก้อน เรียกจาก component ที่อยู่นานกว่ากล่อง
 * ไม่งั้นปิดกล่องทั้งที่ยังไม่รู้ผลแล้วเปิดใหม่ จะได้ requestId ใหม่และบันทึกเงินซ้ำ
 * ออกจากหน้าแล้วกลับมาได้คำขอเดิมจาก `store` จึงเรียกได้เฉพาะหลังโหลดข้อมูลในเบราว์เซอร์แล้ว
 */
export function usePaymentAttempt<TBody extends { requestId: string }, TSaved>(
  options: UseMutationOptions<TSaved, Error, TBody>,
  store: PendingRequestStore<TBody>,
  onSaved: (saved: TSaved) => void,
) {
  const { mutate } = useMutation({
    ...options,
    // callback ของ mutate ไม่ทำงานเมื่อออกจากหน้าไปแล้ว
    onSuccess: (_saved, { requestId }) => store.remove(requestId),
  })
  const [state, setState] = useState<AttemptState<TBody>>(() => restoreAttempt(store.read()))
  const [isOpen, setIsOpen] = useState(false)
  // state เปลี่ยนหลัง render ถัดไป จึงยังกันการกดรัวไม่ได้
  const stateRef = useRef(state)

  const dispatch = (event: AttemptEvent<TBody>) => {
    const next = reduceAttempt(stateRef.current, event)
    const isChanged = next !== stateRef.current
    syncPending(store, stateRef.current, next)
    stateRef.current = next
    setState(next)
    return isChanged
  }

  const start = (event: AttemptEvent<TBody>) => {
    if (!dispatch(event)) return
    const { body } = stateRef.current
    if (!body) return
    mutate(body, {
      onSuccess: (saved) => {
        dispatch({ type: "saved" })
        setIsOpen(false)
        onSaved(saved)
      },
      onError: (error) => dispatch({ type: "failed", error, isUnknown: isResultUnknown(error) }),
    })
  }

  return {
    requestId: state.requestId,
    isOpen,
    open: () => {
      dispatch({ type: "open", newRequestId: crypto.randomUUID() })
      setIsOpen(true)
    },
    close: () => setIsOpen(false),
    send: (body: TBody) => start({ type: "send", body }),
    resend: () => start({ type: "resend" }),
    forget: canForget(state) ? () => void dispatch({ type: "forget" }) : undefined,
    unknownBody: getUnknownBody(state),
    isUnresolved: isUnresolved(state),
    /** รวมหลังบันทึกแล้ว เพราะกล่องยังแสดงอยู่ระหว่างปิด */
    isSending: state.status === "sending" || state.status === "saved",
    error: state.error ? handleError(state.error) : undefined,
  }
}

export type PaymentAttempt<TBody extends { requestId: string }> = Omit<
  ReturnType<typeof usePaymentAttempt<TBody, unknown>>,
  "open"
>
