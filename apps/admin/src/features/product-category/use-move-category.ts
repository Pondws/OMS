"use client"

import { useCallback, useEffect, useRef, useState, type RefObject } from "react"
import { toast } from "sonner"

import { handleError } from "@/lib/handle-error"
import type { MoveDirection } from "@/types/move-direction-type"

import { menuTriggerId } from "./product-category.columns"
import { useMoveProductCategory } from "./product-category.queries"
import type { ProductCategoryType } from "./product-category.types"

/** ย้ายหมวดขึ้นหรือลงหนึ่งขั้น แล้วคืนโฟกัสให้เมนูของหมวดนั้น เพื่อให้ย้ายต่อด้วยคีย์บอร์ดได้ */
export function useMoveCategory(containerRef: RefObject<HTMLElement | null>) {
  const { mutate } = useMoveProductCategory()
  const isMoving = useRef(false)
  const [moved, setMoved] = useState<{ id: string } | null>(null)

  useEffect(() => {
    // โฟกัสหายเมื่อแถวเปลี่ยนที่หรือไปอยู่หน้าอื่น ถ้ายังอยู่ที่อื่นแปลว่าผู้ใช้ไปทำอย่างอื่นแล้ว
    if (!moved || document.activeElement !== document.body) return
    const trigger = document.getElementById(menuTriggerId(moved.id))
    ;(trigger ?? containerRef.current)?.focus()
  }, [moved, containerRef])

  // ต้องคงเดิมทุก render เพราะคอลัมน์สร้างจากค่านี้
  return useCallback(
    ({ id, name }: ProductCategoryType.ListItem, direction: MoveDirection) => {
      // ตารางยังเป็นลำดับเก่าจนกว่าจะโหลดใหม่เสร็จ กดซ้ำตอนนี้จะย้ายผิดจากที่เห็น
      if (isMoving.current) return
      isMoving.current = true

      mutate(
        { id, direction },
        {
          onSuccess: () => toast.success(`จัดลำดับ "${name}" แล้ว`),
          onError: (error) => toast.error(handleError(error)),
          onSettled: () => {
            isMoving.current = false
            setMoved({ id })
          },
        },
      )
    },
    [mutate],
  )
}
