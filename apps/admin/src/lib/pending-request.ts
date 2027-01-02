import type { z } from "zod"

import { removeStoredByPrefix, tryStorage } from "./session-storage"

const PREFIX = "pending-request"
const userPrefix = (userId: string) => `${PREFIX}:${userId}:`

type Options<TBody> = {
  userId: string
  /** ไม่ซ้ำกันในคำขอของผู้ใช้คนเดียว */
  name: string
  schema: z.ZodType<TBody>
}

/** คำขอที่ยังไม่รู้ผล อยู่ต่อแม้โหลดหน้าใหม่ และหายเมื่อปิดแท็บ */
export const pendingRequestStore = <TBody extends { requestId: string }>({
  userId,
  name,
  schema,
}: Options<TBody>) => {
  const key = userPrefix(userId) + name
  const read = () =>
    tryStorage(() => schema.parse(JSON.parse(sessionStorage.getItem(key) ?? "null")))

  return {
    read,
    save: (body: TBody) => void tryStorage(() => sessionStorage.setItem(key, JSON.stringify(body))),
    /** ต้องบอก requestId เพราะคำตอบของคำขอก่อนอาจมาหลังเริ่มคำขอใหม่ */
    remove: (requestId: string) => {
      if (read()?.requestId === requestId) tryStorage(() => sessionStorage.removeItem(key))
    },
  }
}

export type PendingRequestStore<TBody extends { requestId: string }> = ReturnType<
  typeof pendingRequestStore<TBody>
>

/** ใช้ตอนกดออกจากระบบเท่านั้น session หมดอายุต้องเก็บไว้ให้คนเดิมกลับมาตรวจผล */
export const clearPendingRequests = (userId: string) => removeStoredByPrefix(userPrefix(userId))
