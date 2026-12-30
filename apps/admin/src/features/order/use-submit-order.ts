"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { isEditLost } from "./order-form.errors"
import { createOrderMutation } from "./order.queries"
import type { OrderType } from "./order.types"
import { useResendable } from "./use-resendable"

type Options = {
  onCreated: (order: { id: string; number: number }, hasLostEdit: boolean) => void
  /** API ปฏิเสธแน่นอนแล้ว ไม่มีออเดอร์ถูกสร้าง */
  onRefused: (error: unknown) => void
}

/** requestId ใช้ค่าเดียวตลอดอายุของฟอร์ม ส่งกี่ครั้งก็ได้ออเดอร์เดียว */
export function useSubmitOrder({ onCreated, onRefused }: Options) {
  const [requestId] = useState(() => crypto.randomUUID())
  const submission = useResendable({
    mutation: createOrderMutation(useQueryClient()),
    onDone: ({ isNew, ...order }, body: OrderType.CreateBody, uncertain) =>
      onCreated(order, isEditLost(isNew, body, uncertain)),
    onRefused,
  })
  return { requestId, ...submission }
}
