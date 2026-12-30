"use client"

import { useEffect, useRef, useState, type RefObject } from "react"

const INVALID_FIELD = '[aria-invalid="true"], [data-invalid="true"]'

/**
 * พาโฟกัสไปช่องแรกที่ผิดหลังแสดงข้อความแล้ว เรียกซ้ำได้ทุกครั้งที่กดบันทึก
 * ไม่มีช่องผิดจะไปที่ `fallbackRef` ถ้าส่งมา
 */
export function useFocusInvalid<TElement extends HTMLElement>(
  fallbackRef?: RefObject<HTMLElement | null>,
) {
  const ref = useRef<TElement>(null)
  // object ใหม่ทุกครั้ง เพื่อให้กดซ้ำแล้วโฟกัสย้ายอีกรอบ
  const [request, setRequest] = useState<object | null>(null)

  useEffect(() => {
    if (!request) return
    const invalid = ref.current?.querySelector<HTMLElement>(INVALID_FIELD)
    const target = invalid ?? fallbackRef?.current
    target?.focus()
  }, [request, fallbackRef])

  return { ref, focusInvalid: () => setRequest({}) }
}
