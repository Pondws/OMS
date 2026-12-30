"use client"

import { useRef, useState } from "react"
import { useMutation, type UseMutationOptions } from "@tanstack/react-query"

import { isResultUnknown } from "@/lib/handle-error"

/**
 * ส่งคำสั่งเงินที่มี requestId ซึ่งใช้ค่าเดียวตลอดอายุของกล่อง ส่งกี่ครั้งก็ได้รายการเดียว
 * ไม่รู้ผลแล้วต้องส่งเนื้อหาเดิมเท่านั้น เพราะ API คืนรายการเดิมโดยไม่ดูว่ายอดเปลี่ยนไป
 */
export function useSendOnce<TBody extends { requestId: string }, TSaved>(
  options: UseMutationOptions<TSaved, Error, TBody>,
  onSaved: (saved: TSaved) => void,
) {
  const [requestId] = useState(() => crypto.randomUUID())
  const { mutate, isPending, isSuccess, error } = useMutation(options)
  // isPending เปลี่ยนหลัง render ถัดไป จึงยังกันการกดรัวไม่ได้
  const isSendingRef = useRef(false)
  const [unknownBody, setUnknownBody] = useState<TBody | null>(null)

  const send = (body: TBody) => {
    if (isSendingRef.current) return
    isSendingRef.current = true
    mutate(body, {
      onSuccess: onSaved,
      onError: (error) => {
        isSendingRef.current = false
        setUnknownBody(isResultUnknown(error) ? body : null)
      },
    })
  }

  return {
    requestId,
    send,
    resend: () => {
      if (unknownBody) send(unknownBody)
    },
    isUnknown: unknownBody !== null,
    isSending: isPending || isSuccess,
    /** เหตุผลที่ API ปฏิเสธ ไม่มีอะไรถูกบันทึก */
    refusal: unknownBody ? null : error,
  }
}
