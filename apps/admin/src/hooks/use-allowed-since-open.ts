"use client"

import { useState } from "react"

/**
 * มีสิทธิ์ตั้งแต่ตอนเปิด `key` นี้ แม้จะเสียสิทธิ์ไประหว่างทาง
 * ใช้คงฟอร์มไว้ เพื่อให้ข้อมูลที่กรอกยังอยู่เมื่อเพิ่งถูกเปลี่ยน role
 */
export function useAllowedSinceOpen(key: string | null, isAllowed: boolean) {
  const [state, setState] = useState({ key, allowed: isAllowed })
  if (key === state.key && (state.allowed || !isAllowed)) return state.allowed

  setState({ key, allowed: isAllowed })
  return isAllowed
}
