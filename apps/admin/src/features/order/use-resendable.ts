"use client"

import { useRef, useState } from "react"
import { useMutation, type UseMutationOptions } from "@tanstack/react-query"

import { isResultUnknown } from "@/lib/handle-error"

type Options<TBody, TResult> = {
  mutation: UseMutationOptions<TResult, Error, TBody>
  /** `uncertain` คือเนื้อหาของครั้งก่อน ๆ ที่ส่งแล้วไม่รู้ผล */
  onDone: (result: TResult, body: TBody, uncertain: TBody[]) => void
  /** API ปฏิเสธแน่นอนแล้ว ไม่มีอะไรถูกบันทึก */
  onRefused: (error: unknown) => void
}

/** การส่งฟอร์มที่คำตอบอาจหายไป ใช้กับ API ที่ส่งเนื้อหาเดิมซ้ำแล้วไม่เขียนซ้ำเท่านั้น */
export function useResendable<TBody, TResult>({
  mutation,
  onDone,
  onRefused,
}: Options<TBody, TResult>) {
  const { mutate, isPending, isSuccess } = useMutation(mutation)
  // isPending เปลี่ยนหลัง render ถัดไป จึงยังกันการกดรัวไม่ได้
  const isSendingRef = useRef(false)
  /** ทุกครั้งที่ไม่รู้ผล ข้อมูลอาจถูกบันทึกจากเนื้อหาของครั้งใดก็ได้ */
  const [uncertain, setUncertain] = useState<TBody[]>([])
  const [isUnknown, setIsUnknown] = useState(false)

  const send = (body: TBody) => {
    if (isSendingRef.current) return
    isSendingRef.current = true
    mutate(body, {
      onSuccess: (result) => onDone(result, body, uncertain),
      onError: (error) => {
        isSendingRef.current = false
        if (isResultUnknown(error)) {
          setUncertain([...uncertain, body])
          setIsUnknown(true)
          return
        }
        setIsUnknown(false)
        onRefused(error)
      },
    })
  }

  return {
    send,
    /** ส่งเนื้อหาเดิมทุกอย่าง เพื่อให้รู้ผลของครั้งก่อน */
    resend: () => {
      const last = uncertain.at(-1)
      if (last) send(last)
    },
    /** ยอมแก้ต่อทั้งที่ยังไม่รู้ผล */
    unlock: () => setIsUnknown(false),
    isUnknown,
    isSending: isPending || isSuccess,
    isDone: isSuccess,
    /** จำนวนครั้งที่ส่งแล้วไม่รู้ผล */
    unknownCount: uncertain.length,
    /** ข้อมูลอาจถูกบันทึกไปแล้ว */
    mayExist: isPending || uncertain.length > 0,
  }
}
