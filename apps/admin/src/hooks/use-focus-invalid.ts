"use client"

import { useEffect, useRef, useState } from "react"

const INVALID_FIELD = '[aria-invalid="true"], [data-invalid="true"]'

/** พาโฟกัสไปช่องแรกที่ผิดหลังแสดงข้อความแล้ว เรียกซ้ำได้ทุกครั้งที่กดบันทึก */
export function useFocusInvalid<TElement extends HTMLElement>() {
  const ref = useRef<TElement>(null)
  // object ใหม่ทุกครั้ง เพื่อให้กดซ้ำแล้วโฟกัสย้ายอีกรอบ
  const [request, setRequest] = useState<object | null>(null)

  useEffect(() => {
    if (request) ref.current?.querySelector<HTMLElement>(INVALID_FIELD)?.focus()
  }, [request])

  return { ref, focusInvalid: () => setRequest({}) }
}
