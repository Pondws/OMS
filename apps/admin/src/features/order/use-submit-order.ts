"use client"

import { useRef, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { isResultUnknown } from "@/lib/handle-error"

import { isEditLost } from "./order-form.errors"
import { createOrderMutation } from "./order.queries"
import type { OrderType } from "./order.types"

type Options = {
  onCreated: (order: { id: string; number: number }, hasLostEdit: boolean) => void
  /** API ปฏิเสธแน่นอนแล้ว ไม่มีออเดอร์ถูกสร้าง */
  onRefused: (error: unknown) => void
}

/** requestId ใช้ค่าเดียวตลอดอายุของฟอร์ม ส่งกี่ครั้งก็ได้ออเดอร์เดียว */
export function useSubmitOrder({ onCreated, onRefused }: Options) {
  const [requestId] = useState(() => crypto.randomUUID())
  const { mutate, isPending, isSuccess } = useMutation(createOrderMutation(useQueryClient()))
  // isPending เปลี่ยนหลัง render ถัดไป จึงยังกันการกดรัวไม่ได้
  const isSendingRef = useRef(false)
  /** ทุกครั้งที่ไม่รู้ผล ออเดอร์อาจถูกสร้างจากเนื้อหาของครั้งใดก็ได้ */
  const [uncertain, setUncertain] = useState<OrderType.CreateBody[]>([])
  const [isUnknown, setIsUnknown] = useState(false)

  const send = (body: OrderType.CreateBody) => {
    if (isSendingRef.current) return
    isSendingRef.current = true
    mutate(body, {
      onSuccess: ({ isNew, ...order }) => onCreated(order, isEditLost(isNew, body, uncertain)),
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
    requestId,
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
    isCreated: isSuccess,
    /** จำนวนครั้งที่ส่งแล้วไม่รู้ผล */
    unknownCount: uncertain.length,
    /** ออเดอร์อาจถูกสร้างไปแล้ว */
    mayExist: isPending || uncertain.length > 0,
  }
}
