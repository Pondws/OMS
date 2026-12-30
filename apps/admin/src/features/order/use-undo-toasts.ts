"use client"

import { useCallback, useRef } from "react"
import { toast } from "sonner"

/** ข้อความที่มีปุ่มเลิกทำ อยู่ต่อได้แม้เปลี่ยนขั้น จึงต้องปิดเองเมื่อค่าห้ามเปลี่ยนแล้ว */
export function useUndoToasts() {
  const openRef = useRef(new Set<string>())

  const showUndo = useCallback((message: string, onUndo: () => void) => {
    const id = crypto.randomUUID()
    openRef.current.add(id)
    toast(message, {
      id,
      action: {
        label: "เลิกทำ",
        // ปุ่มยังกดได้ระหว่างที่ข้อความกำลังเลือนหาย
        onClick: () => {
          if (openRef.current.delete(id)) onUndo()
        },
      },
    })
  }, [])

  const dismissUndo = useCallback(() => {
    openRef.current.forEach((id) => toast.dismiss(id))
    openRef.current.clear()
  }, [])

  return { showUndo, dismissUndo }
}
