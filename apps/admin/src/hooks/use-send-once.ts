import { useRef } from "react"
import type { MutateOptions } from "@tanstack/react-query"

type Mutate<TData, TError, TVariables, TContext> = (
  variables: TVariables,
  options?: MutateOptions<TData, TError, TVariables, TContext>,
) => void

/**
 * ห่อ `mutate` ของฟอร์มที่ปิดหรือออกจากหน้าหลังบันทึก กดบันทึกรัว ๆ แล้วส่งครั้งเดียว
 * `isPending` ยังกันไม่ได้ เพราะเปลี่ยนหลัง render ถัดไป และกลับเป็น false ก่อนฟอร์มหายไปจากจอ
 * บันทึกสำเร็จแล้วจึงไม่ให้ส่งอีก
 */
export function useSendOnce<TData, TError, TVariables, TContext>(
  mutate: Mutate<TData, TError, TVariables, TContext>,
): Mutate<TData, TError, TVariables, TContext> {
  const isSentRef = useRef(false)

  return (variables, options) => {
    if (isSentRef.current) return
    isSentRef.current = true
    mutate(variables, {
      ...options,
      onError: (...args) => {
        isSentRef.current = false
        options?.onError?.(...args)
      },
    })
  }
}
