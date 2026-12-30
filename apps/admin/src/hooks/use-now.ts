"use client"

import { useEffect, useState } from "react"

const MINUTE = 60_000

/** เวลาปัจจุบันที่เดินเองทุกนาที หน้าที่เปิดทิ้งไว้จึงบอกได้ว่าเลยกำหนดแล้ว */
export function useNow() {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE)
    return () => clearInterval(timer)
  }, [])

  return now
}
